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

// Load environment variables from .env.local or .env if they exist (checking current directory and parent directory)
var candidatePaths = new[]
{
    System.IO.Path.Combine(System.IO.Directory.GetCurrentDirectory(), ".env.local"),
    System.IO.Path.Combine(System.IO.Directory.GetCurrentDirectory(), ".env"),
    System.IO.Path.Combine(System.IO.Directory.GetCurrentDirectory(), "..", ".env.local"),
    System.IO.Path.Combine(System.IO.Directory.GetCurrentDirectory(), "..", ".env"),
    System.IO.Path.Combine(AppContext.BaseDirectory, ".env.local"),
    System.IO.Path.Combine(AppContext.BaseDirectory, ".env"),
    System.IO.Path.Combine(AppContext.BaseDirectory, "..", "..", "..", "..", ".env.local"),
    System.IO.Path.Combine(AppContext.BaseDirectory, "..", "..", "..", "..", ".env")
};

foreach (var envFilePath in candidatePaths.Distinct())
{
    if (System.IO.File.Exists(envFilePath))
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
                
                if (!string.IsNullOrEmpty(envKey))
                {
                    Environment.SetEnvironmentVariable(envKey, envVal);
                }
            }
        }
        break;
    }
}

var builder = WebApplication.CreateBuilder(args);
builder.Configuration.AddEnvironmentVariables();

// Configure lowercase routes
builder.Services.AddRouting(options => options.LowercaseUrls = true);

// Add services to the container.
builder.Services.AddControllers()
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
});

// Configure Database
var connectionString = builder.Configuration.GetConnectionString("DefaultConnection") 
    ?? throw new InvalidOperationException("Connection string 'DefaultConnection' not found.");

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
});

// Configure Cloudinary
builder.Services.Configure<CloudinarySettings>(builder.Configuration.GetSection("Cloudinary"));

// Register Dependencies
builder.Services.AddHttpClient();
builder.Services.AddScoped<JwtHelper>();
builder.Services.AddScoped<IAuthService, AuthService>();
builder.Services.AddScoped<ICourseService, CourseService>();
builder.Services.AddScoped<IProjectService, ProjectService>();
builder.Services.AddScoped<IFileUploadService, FileUploadService>();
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
    }
}

// Configure the HTTP request pipeline.
app.UseMiddleware<ExceptionMiddleware>();

if (app.Environment.IsDevelopment())
{
    app.UseSwagger();
    app.UseSwaggerUI();
}

app.UseHttpsRedirection();

// Enable CORS — origins are configured per environment in Cors:AllowedOrigins with dynamic preview URL matching
var configuredOrigins = builder.Configuration.GetSection("Cors:AllowedOrigins").Get<string[]>()
    ?? ["http://localhost:3000", "http://localhost:3001", "https://vdcbd.vercel.app", "https://vdcbd.com", "https://www.vdcbd.com"];

app.UseCors(options =>
{
    options.SetIsOriginAllowed(origin =>
    {
        if (string.IsNullOrWhiteSpace(origin)) return false;

        // Exact match against configured origins
        if (configuredOrigins.Any(o => o.TrimEnd('/').Equals(origin.TrimEnd('/'), StringComparison.OrdinalIgnoreCase)))
            return true;

        if (Uri.TryCreate(origin, UriKind.Absolute, out var uri))
        {
            // Allow localhost on any port
            if (uri.Host.Equals("localhost", StringComparison.OrdinalIgnoreCase) || uri.Host.Equals("127.0.0.1", StringComparison.OrdinalIgnoreCase))
                return true;

            // Allow all Vercel deployments (*.vercel.app)
            if (uri.Host.EndsWith(".vercel.app", StringComparison.OrdinalIgnoreCase) || uri.Host.Equals("vercel.app", StringComparison.OrdinalIgnoreCase))
                return true;

            // Allow custom production domains (vdcbd.com, www.vdcbd.com, and subdomains)
            if (uri.Host.Equals("vdcbd.com", StringComparison.OrdinalIgnoreCase) ||
                uri.Host.EndsWith(".vdcbd.com", StringComparison.OrdinalIgnoreCase) ||
                uri.Host.Equals("itsniloy.eu.org", StringComparison.OrdinalIgnoreCase) ||
                uri.Host.EndsWith(".itsniloy.eu.org", StringComparison.OrdinalIgnoreCase))
                return true;
        }

        return false;
    })
    .AllowAnyHeader()
    .AllowAnyMethod();
});

// Security Headers Middleware
app.Use(async (context, next) =>
{
    context.Response.Headers.Append("X-Frame-Options", "DENY");
    context.Response.Headers.Append("X-Content-Type-Options", "nosniff");
    context.Response.Headers.Append("Referrer-Policy", "strict-origin-when-cross-origin");
    context.Response.Headers.Append("Content-Security-Policy", "default-src 'self' https:; img-src 'self' data: https://res.cloudinary.com https://images.unsplash.com https://img.freepik.com https://images.freepik.com; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com; frame-ancestors 'none';");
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
