using System.Net.Http.Headers;
using System.Security.Cryptography;
using System.Text;
using System.Text.Json;
using System.Text.Json.Nodes;
using Microsoft.AspNetCore.Mvc;
using VDCBD.API.Common;
using VDCBD.API.Interfaces;

namespace VDCBD.API.Controllers
{
    [Route("api/[controller]")]
    [ApiController]
    public class WebhookController : ControllerBase
    {
        private readonly ICmsService _cmsService;
        private readonly IHttpClientFactory _httpClientFactory;
        private readonly IConfiguration _configuration;
        private readonly ILogger<WebhookController> _logger;

        public WebhookController(
            ICmsService cmsService,
            IHttpClientFactory httpClientFactory,
            IConfiguration configuration,
            ILogger<WebhookController> logger)
        {
            _cmsService = cmsService;
            _httpClientFactory = httpClientFactory;
            _configuration = configuration;
            _logger = logger;
        }

        // WhatsApp Webhook verification (GET /api/webhook/whatsapp)
        [HttpGet("whatsapp")]
        public IActionResult VerifyWebhook(
            [FromQuery(Name = "hub.mode")] string mode,
            [FromQuery(Name = "hub.challenge")] string challenge,
            [FromQuery(Name = "hub.verify_token")] string verifyToken)
        {
            var serverVerifyToken = _configuration["WhatsApp:VerifyToken"];
            if (string.IsNullOrEmpty(serverVerifyToken))
            {
                _logger.LogError("WhatsApp:VerifyToken is not configured. Webhook verification rejected.");
                return Forbid();
            }

            if (mode == "subscribe" && verifyToken != null &&
                CryptographicOperations.FixedTimeEquals(Encoding.UTF8.GetBytes(verifyToken), Encoding.UTF8.GetBytes(serverVerifyToken)))
            {
                return Ok(challenge);
            }

            _logger.LogWarning("WhatsApp webhook verification failed. Mode={Mode}", mode);
            return Forbid();
        }

        // Receives incoming WhatsApp messages (POST /api/webhook/whatsapp)
        [HttpPost("whatsapp")]
        public async Task<IActionResult> ReceiveMessage()
        {
            try
            {
                using var reader = new StreamReader(Request.Body, Encoding.UTF8);
                var rawBody = await reader.ReadToEndAsync();
                if (!IsAuthorizedWebhookRequest(rawBody))
                {
                    _logger.LogWarning("Rejected unauthorized WhatsApp webhook request.");
                    return Unauthorized(new { error = "Invalid webhook signature or secret." });
                }

                using var doc = JsonDocument.Parse(rawBody);
                var payload = doc.RootElement;
                string sender = "";
                string message = "";

                // 1. Try Meta Cloud API webhook format
                if (payload.TryGetProperty("object", out var obj) && obj.GetString() == "whatsapp_business_account")
                {
                    if (payload.TryGetProperty("entry", out var entryArray) && entryArray.ValueKind == JsonValueKind.Array && entryArray.GetArrayLength() > 0)
                    {
                        var entry = entryArray[0];
                        if (entry.TryGetProperty("changes", out var changesArray) && changesArray.ValueKind == JsonValueKind.Array && changesArray.GetArrayLength() > 0)
                        {
                            var change = changesArray[0];
                            if (change.TryGetProperty("value", out var value))
                            {
                                if (value.TryGetProperty("messages", out var messagesArray) && messagesArray.ValueKind == JsonValueKind.Array && messagesArray.GetArrayLength() > 0)
                                {
                                    var msg = messagesArray[0];
                                    if (msg.TryGetProperty("from", out var fromProp))
                                    {
                                        sender = fromProp.GetString() ?? "";
                                    }
                                    if (msg.TryGetProperty("text", out var textObj) && textObj.TryGetProperty("body", out var bodyProp))
                                    {
                                        message = bodyProp.GetString() ?? "";
                                    }
                                }
                            }
                        }
                    }
                }
                
                // 2. Try simpler n8n webhook format
                if (string.IsNullOrEmpty(sender) || string.IsNullOrEmpty(message))
                {
                    if (payload.TryGetProperty("sender", out var senderProp))
                    {
                        sender = senderProp.GetString() ?? "";
                    }
                    if (payload.TryGetProperty("message", out var msgProp))
                    {
                        message = msgProp.GetString() ?? "";
                    }
                }

                if (string.IsNullOrEmpty(message))
                {
                    return BadRequest("Invalid message payload.");
                }

                // 3. Fetch current grounding context
                string context = "";
                try
                {
                    var cmsBlock = await _cmsService.GetContentBlockByIdentifierAsync("ai-chatbot-context");
                    if (cmsBlock?.IsActive == true && !string.IsNullOrEmpty(cmsBlock.Content))
                    {
                        context = cmsBlock.Content;
                    }
                }
                catch (Exception ex)
                {
                    // Fallback to seed context if CMS lookup fails — log so we know it happened
                    _logger.LogWarning(ex, "Failed to load AI chatbot context from CMS. Using fallback.");
                    context = "Victory Design & Construction (VDCBD) is a leading architectural design and structural consultancy firm in Bangladesh.\nContacts: +88 01779481486";
                }

                // 4. Generate bot response using Gemini or Local Fallback
                string responseText = await GenerateResponseAsync(message, context);

                // 5. Respond back to caller (n8n expects the reply text in the response body to send it to the WhatsApp message)
                return Ok(new { recipient = sender, response = responseText });
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Unhandled error processing WhatsApp webhook message.");
                // Do not expose internal error details to the webhook caller
                return StatusCode(500, new { error = "An error occurred processing the message." });
            }
        }

        private bool IsAuthorizedWebhookRequest(string rawBody)
        {
            var appSecret = _configuration["WhatsApp:AppSecret"];
            var sigHeader = Request.Headers["X-Hub-Signature-256"].ToString();
            if (!string.IsNullOrEmpty(appSecret) && !string.IsNullOrEmpty(sigHeader) && sigHeader.StartsWith("sha256=", StringComparison.OrdinalIgnoreCase))
            {
                var expectedBytes = HMACSHA256.HashData(Encoding.UTF8.GetBytes(appSecret), Encoding.UTF8.GetBytes(rawBody));
                var expectedHex = Convert.ToHexStringLower(expectedBytes);
                var providedHex = sigHeader["sha256=".Length..].Trim().ToLowerInvariant();
                if (CryptographicOperations.FixedTimeEquals(Encoding.UTF8.GetBytes(providedHex), Encoding.UTF8.GetBytes(expectedHex)))
                    return true;
            }

            var webhookSecret = _configuration["WhatsApp:WebhookSecret"];
            var providedSecret = Request.Headers["X-Webhook-Secret"].ToString();
            if (!string.IsNullOrEmpty(webhookSecret) && !string.IsNullOrEmpty(providedSecret))
            {
                return CryptographicOperations.FixedTimeEquals(Encoding.UTF8.GetBytes(providedSecret), Encoding.UTF8.GetBytes(webhookSecret));
            }

            return false;
        }

        private async Task<string> GenerateResponseAsync(string query, string context)
        {
            var apiKey = _configuration["Gemini:ApiKey"] ?? Environment.GetEnvironmentVariable("GEMINI_API_KEY");

            if (!string.IsNullOrEmpty(apiKey))
            {
                try
                {
                    var systemPrompt = $"You are a helpful customer support chatbot for Victory Design & Construction (VDCBD), an architectural and structural engineering consultancy company. Use the following context to answer questions about the company, branches, pricing, and courses. Be professional, concise, and helpful. If you do not know the answer, politely ask them to call customer care at +88 01779481486.\n\nContext:\n{context}\n\nUser Question: {query}";
                    
                    var client = _httpClientFactory.CreateClient();
                    var requestBody = new
                    {
                        contents = new[]
                        {
                            new { parts = new[] { new { text = systemPrompt } } }
                        }
                    };

                    using var httpRequest = new HttpRequestMessage(
                        HttpMethod.Post,
                        "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-lite:generateContent")
                    {
                        Content = JsonContent.Create(requestBody)
                    };
                    httpRequest.Headers.Add("x-goog-api-key", apiKey);

                    var response = await client.SendAsync(httpRequest);

                    if (response.IsSuccessStatusCode)
                    {
                        var jsonString = await response.Content.ReadAsStringAsync();
                        var jsonNode = JsonNode.Parse(jsonString);
                        var candidateText = jsonNode?["candidates"]?[0]?["content"]?["parts"]?[0]?["text"]?.ToString();
                        
                        if (!string.IsNullOrEmpty(candidateText))
                        {
                            return candidateText.Trim();
                        }
                    }
                }
                catch (Exception ex)
                {
                    // Gemini API call failed — fall through to local response logic
                    _logger.LogWarning(ex, "Gemini API request failed for query. Falling back to local response.");
                }
            }

            // Local fallback intelligence matching
            return GetLocalFallbackResponse(query, context);
        }

        private string GetLocalFallbackResponse(string query, string context)
        {
            if (string.IsNullOrEmpty(context))
            {
                return "Victory Design & Construction (VDCBD) is a leading architectural design and structural consultancy firm in Bangladesh. Please call customer care at +88 01779481486 for inquiries.";
            }

            var normalizedQuery = query.ToLowerInvariant();

            // Courses inquiry
            if (normalizedQuery.Contains("course") || normalizedQuery.Contains("training") || 
                normalizedQuery.Contains("learn") || normalizedQuery.Contains("class") || normalizedQuery.Contains("academy"))
            {
                var courseLines = context.Split('\n')
                    .Where(line => line.ToLowerInvariant().Contains("course") || 
                                   line.ToLowerInvariant().Contains("mastery") || 
                                   line.ToLowerInvariant().Contains("revit") || 
                                   line.ToLowerInvariant().Contains("supervision") || 
                                   line.ToLowerInvariant().Contains("bdt"))
                    .Select(line => $"📚 {line.Trim().TrimStart('-').Trim()}")
                    .ToList();

                if (courseLines.Count > 0)
                {
                    return $"Victory Design & Construction offers the following professional courses:\n\n{string.Join("\n", courseLines)}\n\nTo enroll, visit our Training page or call us directly!";
                }
            }

            // Office Branches / Locations
            if (normalizedQuery.Contains("branch") || normalizedQuery.Contains("office") || 
                normalizedQuery.Contains("location") || normalizedQuery.Contains("where") || normalizedQuery.Contains("address"))
            {
                var branchLines = context.Split('\n')
                    .Where(line => line.ToLowerInvariant().Contains("branch") || 
                                   line.ToLowerInvariant().Contains("complex") || 
                                   line.ToLowerInvariant().Contains("cumilla") || 
                                   line.ToLowerInvariant().Contains("dhaka") || 
                                   line.ToLowerInvariant().Contains("bazar"))
                    .Select(line => $"📍 {line.Trim().TrimStart('-').Trim()}")
                    .ToList();

                if (branchLines.Count > 0)
                {
                    return $"Our branch offices are located at:\n\n{string.Join("\n", branchLines)}";
                }
            }

            // Contacts
            if (normalizedQuery.Contains("contact") || normalizedQuery.Contains("phone") || 
                normalizedQuery.Contains("email") || normalizedQuery.Contains("call") || 
                normalizedQuery.Contains("number") || normalizedQuery.Contains("mobile"))
            {
                var contactLines = context.Split('\n')
                    .Where(line => line.ToLowerInvariant().Contains("phone") || 
                                   line.ToLowerInvariant().Contains("email") || 
                                   line.ToLowerInvariant().Contains("contact"))
                    .Select(line => $"📞 {line.Trim().TrimStart('-').Trim()}")
                    .ToList();

                if (contactLines.Count > 0)
                {
                    return $"You can reach VDCBD Customer Support at:\n\n{string.Join("\n", contactLines)}";
                }
            }

            // Services
            if (normalizedQuery.Contains("service") || normalizedQuery.Contains("do you do") || 
                normalizedQuery.Contains("offer") || normalizedQuery.Contains("work"))
            {
                var serviceLines = context.Split('\n')
                    .Where(line => line.ToLowerInvariant().Contains("service") || 
                                   line.ToLowerInvariant().Contains("architectural") || 
                                   line.ToLowerInvariant().Contains("structural") || 
                                   line.ToLowerInvariant().Contains("design") || 
                                   line.ToLowerInvariant().Contains("estimation") || 
                                   line.ToLowerInvariant().Contains("interior"))
                    .Select(line => $"⚙️ {line.Trim().TrimStart('-').Trim()}")
                    .ToList();

                if (serviceLines.Count > 0)
                {
                    return $"We provide professional engineering consultancy services:\n\n{string.Join("\n", serviceLines)}";
                }
            }

            // Paragraph overlap matcher
            var queryWords = normalizedQuery
                .Split(' ', StringSplitOptions.RemoveEmptyEntries)
                .Where(w => w.Length > 3 && !new[] { "what", "your", "have", "with", "this", "that", "about" }.Contains(w))
                .ToList();

            var paragraphs = context.Split(new[] { "\n\n" }, StringSplitOptions.RemoveEmptyEntries);
            string bestParagraph = "";
            int maxMatches = 0;

            foreach (var paragraph in paragraphs)
            {
                int matches = 0;
                var lowerPara = paragraph.ToLowerInvariant();
                foreach (var word in queryWords)
                {
                    if (lowerPara.Contains(word))
                    {
                        matches++;
                    }
                }

                if (matches > maxMatches)
                {
                    maxMatches = matches;
                    bestParagraph = paragraph;
                }
            }

            if (maxMatches > 0 && !string.IsNullOrEmpty(bestParagraph))
            {
                return bestParagraph;
            }

            // Default response using intro
            var intro = paragraphs.Length > 0 ? paragraphs[0] : "Victory Design & Construction (VDCBD) is a leading architectural design and structural consultancy firm in Bangladesh.";
            return $"{intro}\n\nNeed immediate help? Call us at +88 01779481486 or email victorydesign72@gmail.com.";
        }
    }
}
