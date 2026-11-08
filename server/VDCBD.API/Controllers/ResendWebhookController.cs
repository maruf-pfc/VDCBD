using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using VDCBD.API.Email;

namespace VDCBD.API.Controllers
{
    [ApiController]
    [Route("api/webhooks/resend")]
    public class ResendWebhookController : ControllerBase
    {
        private readonly IResendWebhookHandler _webhookHandler;
        private readonly ILogger<ResendWebhookController> _logger;

        public ResendWebhookController(
            IResendWebhookHandler webhookHandler,
            ILogger<ResendWebhookController> logger)
        {
            _webhookHandler = webhookHandler;
            _logger = logger;
        }

        [HttpPost]
        [AllowAnonymous]
        public async Task<IActionResult> ReceiveWebhook()
        {
            var svixId = Request.Headers["svix-id"].ToString();
            var svixTimestamp = Request.Headers["svix-timestamp"].ToString();
            var svixSignature = Request.Headers["svix-signature"].ToString();

            using var reader = new StreamReader(Request.Body);
            var rawBody = await reader.ReadToEndAsync();

            if (string.IsNullOrWhiteSpace(rawBody))
            {
                _logger.LogWarning("Resend webhook called with empty body.");
                return BadRequest(new { error = "Empty webhook payload." });
            }

            var isValid = _webhookHandler.VerifySignature(rawBody, svixId, svixTimestamp, svixSignature);
            if (!isValid)
            {
                _logger.LogWarning("Resend webhook rejected: signature verification failed for Svix-ID {Id}", svixId);
                return Unauthorized(new { error = "Invalid webhook signature." });
            }

            await _webhookHandler.HandleWebhookEventAsync(rawBody, HttpContext.RequestAborted);
            return Ok(new { success = true });
        }
    }
}

