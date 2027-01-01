using System.Text;
using VDCBD.API.Configs;
using VDCBD.API.Helpers;
using VDCBD.API.Interfaces;
using VDCBD.API.Middlewares;
using VDCBD.API.Models;
using VDCBD.API.Services;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;
using Asp.Versioning;
using Microsoft.AspNetCore.RateLimiting;
using System.Threading.RateLimiting;
using Npgsql;
using Serilog;
using FluentValidation;
using VDCBD.API.Repositories;
using Microsoft.AspNetCore.HttpOverrides;
using VDCBD.API.Email;

// Load environment variables from .env and .env.local across potential paths (.env first, then .env.local overrides)
var searchDirs = new[]
{
    AppContext.BaseDirectory,
    System.IO.Path.Combine(AppContext.BaseDirectory, "..", "..", "..", ".."),
    System.IO.Path.Combine(AppContext.BaseDirectory, "..", "..", "..", "..", "server"),
    System.IO.Path.Combine(AppContext.BaseDirectory, "..", "..", "..", "..", "server", "VDCBD.API"),
    System.IO.Directory.GetCurrentDirectory(),
    System.IO.Path.Combine(System.IO.Directory.GetCurrentDirectory(), ".."),
    System.IO.Path.Combine(System.IO.Directory.GetCurrentDirectory(), "server"),
    System.IO.Path.Combine(System.IO.Directory.GetCurrentDirectory(), "server", "VDCBD.API")
};

var envFilesToLoad = new List<string>();
foreach (var dir in searchDirs)
{
    if (!System.IO.Directory.Exists(dir)) continue;
    var envPath = System.IO.Path.GetFullPath(System.IO.Path.Combine(dir, ".env"));
    var envLocalPath = System.IO.Path.GetFullPath(System.IO.Path.Combine(dir, ".env.local"));
    if (System.IO.File.Exists(envPath) && !envFilesToLoad.Contains(envPath)) envFilesToLoad.Add(envPath);
    if (System.IO.File.Exists(envLocalPath) && !envFilesToLoad.Contains(envLocalPath)) envFilesToLoad.Add(envLocalPath);
}

// Real OS/container variables win over files; .env.local still overrides .env.
var processEnvKeys = Environment.GetEnvironmentVariables().Keys.Cast<string>()
    .Where(k => !string.IsNullOrEmpty(Environment.GetEnvironmentVariable(k)))
    .ToHashSet();

foreach (var envFilePath in envFilesToLoad)
{
    foreach (var rawLine in System.IO.File.ReadAllLines(envFilePath))
    {
        var line = rawLine.Trim();
        if (string.IsNullOrWhiteSpace(line) || line.StartsWith("#")) continue;
        var parts = line.Split('=', 2);
        if (parts.Length == 2)
        {
            var envKey = parts[0].Trim();
            var envVal = parts[1].Trim();
            if (envVal.EndsWith(",")) envVal = envVal[..^1].Trim();
            if (envVal.StartsWith("\"") && envVal.EndsWith("\"") && envVal.Length >= 2) envVal = envVal[1..^1];
            else if (envVal.StartsWith("'") && envVal.EndsWith("'") && envVal.Length >= 2) envVal = envVal[1..^1];
            
            if (!string.IsNullOrEmpty(envKey) && !processEnvKeys.Contains(envKey))
            {
                Environment.SetEnvironmentVariable(envKey, envVal);
            }
        }
    }
}

var builder = WebApplication.CreateBuilder(args);
builder.Configuration.AddEnvironmentVariables();

// Configure Serilog structured logging
Log.Logger = new LoggerConfiguration()
    .MinimumLevel.Information()
    .MinimumLevel.Override("Microsoft", Serilog.Events.LogEventLevel.Warning)
    .MinimumLevel.Override("Microsoft.Hosting.Lifetime", Serilog.Events.LogEventLevel.Information)
    .Enrich.FromLogContext()
    .Enrich.WithProperty("Application", "VDCBD.API")
    .WriteTo.Console(outputTemplate: "[{Timestamp:HH:mm:ss} {Level:u3}] {SourceContext}: {Message:lj}{NewLine}{Exception}")
    .WriteTo.File("logs/vdcbd-.log", rollingInterval: RollingInterval.Day, retainedFileCountLimit: 30)
    .CreateLogger();

builder.Host.UseSerilog();

// Configure lowercase routes
builder.Services.AddRouting(options => options.LowercaseUrls = true);

// Configure CORS
var configuredOrigins = builder.Configuration.GetSection("Cors:AllowedOrigins").Get<string[]>()
    ?? ["http://localhost:3000", "http://localhost:3001", "https://vdcbd.vercel.app", "https://vdcbd.com", "https://www.vdcbd.com"];

builder.Services.AddCors(options =>
{
    options.AddDefaultPolicy(policy =>
    {
        policy.SetIsOriginAllowed(origin =>
        {
            if (string.IsNullOrWhiteSpace(origin)) return false;

            if (configuredOrigins.Any(o => o.TrimEnd('/').Equals(origin.TrimEnd('/'), StringComparison.OrdinalIgnoreCase)))
                return true;

            if (builder.Environment.IsDevelopment() && Uri.TryCreate(origin, UriKind.Absolute, out var uri) && uri.IsLoopback)
                return true;

            return false;
        })
        .AllowAnyHeader()
        .AllowAnyMethod()
        .AllowCredentials();
    });
});

// Configure FluentValidation (validators live in VDCBD.Application)
builder.Services.AddValidatorsFromAssemblyContaining<VDCBD.API.Validators.RegisterRequestDtoValidator>();

// Add services to the container.
builder.Services.AddControllers(options =>
{
    options.Filters.Add<ValidationFilter>();
})
    .ConfigureApiBehaviorOptions(options =>
    {
        options.InvalidModelStateResponseFactory = context =>
        {
            var errors = context.ModelState.Values
                .SelectMany(v => v.Errors)
                .Select(e => e.ErrorMessage);

            var response = VDCBD.API.Common.ApiResponse<object>.FailureResponse("Validation failed", errors);
            return new Microsoft.AspNetCore.Mvc.BadRequestObjectResult(response);
        };
    });
builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen();

// Configure API Versioning
builder.Services.AddApiVersioning(options =>
{
    options.DefaultApiVersion = new ApiVersion(1, 0);
    options.AssumeDefaultVersionWhenUnspecified = true;
    options.ReportApiVersions = true;
    options.ApiVersionReader = ApiVersionReader.Combine(
        new UrlSegmentApiVersionReader(),
        new HeaderApiVersionReader("x-api-version"),
        new MediaTypeApiVersionReader("x-api-version")
    );
})
.AddApiExplorer(options =>
{
    options.GroupNameFormat = "'v'VVV";
    options.SubstituteApiVersionInUrl = true;
});

// Configure Rate Limiting
builder.Services.AddRateLimiter(options =>
{
    options.RejectionStatusCode = StatusCodes.Status429TooManyRequests;
    options.GlobalLimiter = PartitionedRateLimiter.Create<HttpContext, string>(httpContext =>
        RateLimitPartition.GetFixedWindowLimiter(
            partitionKey: httpContext.Connection.RemoteIpAddress?.ToString() ?? httpContext.Request.Headers.Host.ToString() ?? "global",
            factory: partition => new FixedWindowRateLimiterOptions
            {
                AutoReplenishment = true,
                PermitLimit = 100,
                QueueLimit = 0,
                Window = TimeSpan.FromMinutes(1)
            }));

    options.AddPolicy("auth-email", httpContext =>
        RateLimitPartition.GetFixedWindowLimiter(
            partitionKey: httpContext.Connection.RemoteIpAddress?.ToString() ?? "auth-ip",
            factory: _ => new FixedWindowRateLimiterOptions
            {
                AutoReplenishment = true,
                PermitLimit = 15,
                QueueLimit = 0,
                Window = TimeSpan.FromMinutes(15)
            }));

    options.AddPolicy("auth-strict", httpContext =>
        RateLimitPartition.GetFixedWindowLimiter(
            partitionKey: httpContext.Connection.RemoteIpAddress?.ToString() ?? "auth-strict-ip",
            factory: _ => new FixedWindowRateLimiterOptions
            {
                AutoReplenishment = true,
                PermitLimit = 10,
                QueueLimit = 0,
                Window = TimeSpan.FromMinutes(1)
            }));
});

// Configure Database
var rawConnectionString = builder.Configuration.GetConnectionString("DefaultConnection") 
    ?? throw new InvalidOperationException("Connection string 'DefaultConnection' not found.");
var connectionString = NormalizeConnectionString(rawConnectionString);

builder.Services.AddDbContext<AppDbContext>(options =>
    options.UseNpgsql(connectionString, npgsqlOptions =>
    {
        npgsqlOptions.EnableRetryOnFailure(3, TimeSpan.FromSeconds(5), null);
        npgsqlOptions.CommandTimeout(30);
    }));

// Configure Identity
builder.Services.AddIdentity<ApplicationUser, IdentityRole>(options =>
    {
        options.Password.RequiredLength = 8;
        options.Password.RequireDigit = true;
        options.Password.RequireLowercase = true;
        options.Password.RequireUppercase = true;
        options.Password.RequireNonAlphanumeric = true;
        options.Lockout.AllowedForNewUsers = true;
        options.Lockout.MaxFailedAccessAttempts = 5;
        options.Lockout.DefaultLockoutTimeSpan = TimeSpan.FromMinutes(15);
    })
    .AddEntityFrameworkStores<AppDbContext>()
    .AddDefaultTokenProviders();

// Configure JWT Authentication
var jwtSettings = builder.Configuration.GetSection("Jwt");
var key = jwtSettings["Key"] ?? throw new InvalidOperationException("JWT Key is missing");
if (string.IsNullOrWhiteSpace(key) || Encoding.UTF8.GetByteCount(key) < 32 || key.Contains("changeme", StringComparison.OrdinalIgnoreCase) || key.Contains("your_", StringComparison.OrdinalIgnoreCase))
{
    throw new InvalidOperationException("JWT Key must be a non-placeholder secret with at least 256 bits of UTF-8 key material.");
}

builder.Services.AddAuthentication(options =>
{
    options.DefaultAuthenticateScheme = JwtBearerDefaults.AuthenticationScheme;
    options.DefaultChallengeScheme = JwtBearerDefaults.AuthenticationScheme;
})
.AddJwtBearer(options =>
{
    options.TokenValidationParameters = new TokenValidationParameters
    {
        ValidateIssuer = true,
        ValidateAudience = true,
        ValidateLifetime = true,
        ValidateIssuerSigningKey = true,
        ValidIssuer = jwtSettings["Issuer"],
        ValidAudience = jwtSettings["Audience"],
        IssuerSigningKey = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(key))
    };
    // Re-check the account and current Identity role so disabled/demoted accounts
    // cannot continue using formerly privileged access tokens.
    options.Events = new JwtBearerEvents
    {
        OnTokenValidated = async context =>
        {
            var principal = context.Principal;
            var userId = principal?.FindFirst(System.Security.Claims.ClaimTypes.NameIdentifier)?.Value;
            var role = principal?.FindFirst(System.Security.Claims.ClaimTypes.Role)?.Value;
            if (string.IsNullOrEmpty(userId) || string.IsNullOrEmpty(role))
            {
                context.Fail("Invalid account claims.");
                return;
            }
            var manager = context.HttpContext.RequestServices.GetRequiredService<UserManager<ApplicationUser>>();
            var user = await manager.FindByIdAsync(userId);
            if (user == null || !user.IsActive || !await manager.IsInRoleAsync(user, role))
            {
                context.Fail("Account or role is no longer active.");
                return;
            }
            var stamp = principal?.FindFirst("security_stamp")?.Value;
            if (string.IsNullOrEmpty(stamp) || !string.Equals(stamp, JwtHelper.HashSecurityStamp(user.SecurityStamp), StringComparison.Ordinal))
                context.Fail("Account credentials have changed.");
        }
    };
});

// Configure Cloudinary
builder.Services.Configure<CloudinarySettings>(builder.Configuration.GetSection("Cloudinary"));

// Configure Resend Transactional Email
builder.Services.Configure<ResendOptions>(options =>
{
    var section = builder.Configuration.GetSection(ResendOptions.SectionName);
    section.Bind(options);

    var envApiKey = Environment.GetEnvironmentVariable("RESEND_API_KEY");
    if (!string.IsNullOrWhiteSpace(envApiKey)) options.ApiKey = envApiKey;

    var envBaseUrl = Environment.GetEnvironmentVariable("RESEND_API_BASE_URL");
    if (!string.IsNullOrWhiteSpace(envBaseUrl)) options.ApiBaseUrl = envBaseUrl;

    var envWebhookSecret = Environment.GetEnvironmentVariable("RESEND_WEBHOOK_SECRET");
    if (!string.IsNullOrWhiteSpace(envWebhookSecret)) options.WebhookSecret = envWebhookSecret;

    var envFromAuth = Environment.GetEnvironmentVariable("RESEND_FROM_AUTH");
    if (!string.IsNullOrWhiteSpace(envFromAuth)) options.FromAuth = envFromAuth;

    var envFromNotifications = Environment.GetEnvironmentVariable("RESEND_FROM_NOTIFICATIONS");
    if (!string.IsNullOrWhiteSpace(envFromNotifications)) options.FromNotifications = envFromNotifications;

    var envFromBilling = Environment.GetEnvironmentVariable("RESEND_FROM_BILLING");
    if (!string.IsNullOrWhiteSpace(envFromBilling)) options.FromBilling = envFromBilling;

    var envFromSupport = Environment.GetEnvironmentVariable("RESEND_FROM_SUPPORT");
    if (!string.IsNullOrWhiteSpace(envFromSupport)) options.FromSupport = envFromSupport;
});

// Register Dependencies
builder.Services.AddHttpClient();
builder.Services.AddHttpClient<IResendApiClient, ResendApiClient>();
builder.Services.AddMemoryCache();
builder.Services.AddScoped<JwtHelper>();
builder.Services.AddScoped<IEmailTemplateService, EmailTemplateService>();
builder.Services.AddScoped<IInvoicePdfService, InvoicePdfService>();
builder.Services.AddScoped<IEmailService, ResendEmailService>();
builder.Services.AddScoped<IEmailNotificationService, EmailNotificationService>();
builder.Services.AddScoped<IResendWebhookHandler, ResendWebhookHandler>();
builder.Services.AddHostedService<EmailOutboxBackgroundService>();
builder.Services.AddScoped<IAuthService, AuthService>();
builder.Services.AddScoped<ICourseService, CourseService>();
builder.Services.AddScoped<IProjectService, ProjectService>();
builder.Services.AddSingleton<IFileUploadService, FileUploadService>();
builder.Services.AddSingleton<IUploadJobService, UploadJobService>();
builder.Services.AddScoped<IPaymentService, PaymentService>();
builder.Services.AddScoped<ICmsService, CmsService>();
builder.Services.AddScoped<ICourseModuleService, CourseModuleService>();
builder.Services.AddScoped<IProgressService, ProgressService>();
builder.Services.AddScoped<IUserService, UserService>();
builder.Services.AddScoped<ICertificateService, CertificateService>();
builder.Services.AddScoped<IJobService, JobService>();
builder.Services.AddScoped<IServiceService, ServiceService>();
builder.Services.AddScoped<IFaqService, FaqService>();
builder.Services.AddScoped<IBlogService, BlogService>();
builder.Services.AddScoped<ISeminarService, SeminarService>();
builder.Services.AddScoped<IPartnerService, PartnerService>();
builder.Services.AddScoped<IDashboardService, DashboardService>();

// Register Repositories and Unit of Work (Repository Pattern)
builder.Services.AddScoped(typeof(IGenericRepository<>), typeof(GenericRepository<>));
builder.Services.AddScoped<IUnitOfWork, UnitOfWork>();

var app = builder.Build();

using (var scope = app.Services.CreateScope())
{
    var services = scope.ServiceProvider;
    try
    {
        var context = services.GetRequiredService<AppDbContext>();
        await context.Database.MigrateAsync();
        await VDCBD.API.Data.DbSeeder.SeedAsync(services);
    }
    catch (Exception ex)
    {
        var logger = services.GetRequiredService<ILogger<Program>>();
        logger.LogError(ex, "An error occurred while migrating or seeding the database.");
        throw;
    }
}

// Forwarded headers for reverse proxies and Cloudflare TLS termination
var forwardedOptions = new ForwardedHeadersOptions
{
    ForwardedHeaders = ForwardedHeaders.XForwardedFor | ForwardedHeaders.XForwardedProto
};
// Trust the default loopback proxies and explicitly configured proxy addresses/CIDRs only.
var forwardLimit = builder.Configuration.GetValue<int?>("ForwardedHeaders:ForwardLimit");
if (forwardLimit.HasValue && forwardLimit.Value > 0)
    forwardedOptions.ForwardLimit = forwardLimit.Value;
foreach (var address in builder.Configuration.GetSection("ForwardedHeaders:KnownProxies").Get<string[]>() ?? [])
{
    if (!System.Net.IPAddress.TryParse(address, out var proxy))
        throw new InvalidOperationException("ForwardedHeaders:KnownProxies contains an invalid IP address.");
    forwardedOptions.KnownProxies.Add(proxy);
}
foreach (var cidr in builder.Configuration.GetSection("ForwardedHeaders:KnownNetworks").Get<string[]>() ?? [])
{
    if (!System.Net.IPNetwork.TryParse(cidr, out var network))
        throw new InvalidOperationException("ForwardedHeaders:KnownNetworks contains an invalid CIDR network.");
    forwardedOptions.KnownIPNetworks.Add(network);
}
app.UseForwardedHeaders(forwardedOptions);

// Enable CORS at the top of the HTTP pipeline before redirects or auth
app.UseCors();

// Serilog HTTP Request Logging
app.UseSerilogRequestLogging();

// Global Exception Handler
app.UseMiddleware<ExceptionMiddleware>();

if (app.Environment.IsDevelopment())
{
    app.UseSwagger();
    app.UseSwaggerUI();
}

if (app.Environment.IsDevelopment() && !string.IsNullOrEmpty(Environment.GetEnvironmentVariable("ASPNETCORE_HTTPS_PORT")))
{
    app.UseHttpsRedirection();
}

if (!app.Environment.IsDevelopment())
{
    app.UseHsts();
}

// Security Headers Middleware
app.Use(async (context, next) =>
{
    context.Response.Headers["X-Frame-Options"] = "DENY";
    context.Response.Headers["X-Content-Type-Options"] = "nosniff";
    context.Response.Headers["Referrer-Policy"] = "strict-origin-when-cross-origin";
    context.Response.Headers["Content-Security-Policy"] = "default-src 'self' https:; img-src 'self' data: https://res.cloudinary.com https://images.unsplash.com https://img.freepik.com https://images.freepik.com; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com; frame-ancestors 'none';";
    await next();
});

// Enable Rate Limiting
app.UseRateLimiter();

app.UseAuthentication();
app.UseAuthorization();

app.MapControllers();

app.MapGet("/health", () => Results.Ok(new { status = "Healthy", timestamp = DateTime.UtcNow })).AllowAnonymous();
app.MapGet("/health/live", () => Results.Ok(new { status = "Live", timestamp = DateTime.UtcNow })).AllowAnonymous();
app.MapGet("/health/ready", async (AppDbContext dbContext, CancellationToken cancellationToken) =>
{
    var canConnect = await dbContext.Database.CanConnectAsync(cancellationToken);
    return canConnect
        ? Results.Ok(new { status = "Ready", timestamp = DateTime.UtcNow })
        : Results.StatusCode(StatusCodes.Status503ServiceUnavailable);
}).AllowAnonymous();

app.Run();

static string NormalizeConnectionString(string raw)
{
    if (string.IsNullOrWhiteSpace(raw)) return raw;
    var trimmed = raw.Trim();
    if (!trimmed.StartsWith("postgresql://", StringComparison.OrdinalIgnoreCase) &&
        !trimmed.StartsWith("postgres://", StringComparison.OrdinalIgnoreCase))
    {
        return trimmed;
    }

    var uri = new Uri(trimmed);
    var builder = new NpgsqlConnectionStringBuilder();

    if (!string.IsNullOrEmpty(uri.Host)) builder.Host = uri.Host;
    if (uri.Port > 0) builder.Port = uri.Port;
    var dbName = uri.AbsolutePath.TrimStart('/');
    if (!string.IsNullOrEmpty(dbName)) builder.Database = dbName;

    if (!string.IsNullOrEmpty(uri.UserInfo))
    {
        var parts = uri.UserInfo.Split(':', 2);
        if (parts.Length > 0 && !string.IsNullOrEmpty(parts[0]))
            builder.Username = Uri.UnescapeDataString(parts[0]);
        if (parts.Length > 1 && !string.IsNullOrEmpty(parts[1]))
            builder.Password = Uri.UnescapeDataString(parts[1]);
    }

    if (!string.IsNullOrEmpty(uri.Query))
    {
        var query = uri.Query.TrimStart('?');
        var pairs = query.Split('&', StringSplitOptions.RemoveEmptyEntries);
        foreach (var pair in pairs)
        {
            var kv = pair.Split('=', 2);
            var k = Uri.UnescapeDataString(kv[0]).Trim();
            var v = kv.Length > 1 ? Uri.UnescapeDataString(kv[1]).Trim() : "";

            if (k.Equals("sslmode", StringComparison.OrdinalIgnoreCase))
            {
                if (Enum.TryParse<SslMode>(v, true, out var sm)) builder.SslMode = sm;
            }
            else if (k.Equals("channel_binding", StringComparison.OrdinalIgnoreCase))
            {
                if (Enum.TryParse<ChannelBinding>(v, true, out var cb)) builder.ChannelBinding = cb;
            }
            else
            {
                builder[k] = v;
            }
        }
    }

    return builder.ConnectionString;
}
