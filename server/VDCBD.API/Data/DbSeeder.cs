using VDCBD.API.Configs;
using VDCBD.API.Models;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;

namespace VDCBD.API.Data
{
    public static class DbSeeder
    {
        public static async Task SeedAsync(IServiceProvider serviceProvider)
        {
            var roleManager = serviceProvider.GetRequiredService<RoleManager<IdentityRole>>();
            var userManager = serviceProvider.GetRequiredService<UserManager<ApplicationUser>>();
            var configuration = serviceProvider.GetRequiredService<IConfiguration>();

            // Ensure essential roles exist
            string[] roles = { "Admin", "Student", "User" };
            foreach (var role in roles)
            {
                if (!await roleManager.RoleExistsAsync(role))
                {
                    await roleManager.CreateAsync(new IdentityRole(role));
                }
            }

            // Provision admin account if configured and not yet existing, or sync password if already existing
            var adminEmail = Environment.GetEnvironmentVariable("Admin__Email")
                ?? Environment.GetEnvironmentVariable("Admin:Email")
                ?? configuration["Admin:Email"]
                ?? configuration["Admin__Email"];

            var adminPassword = Environment.GetEnvironmentVariable("Admin__Password")
                ?? Environment.GetEnvironmentVariable("Admin:Password")
                ?? configuration["Admin:Password"]
                ?? configuration["Admin__Password"];

            var adminName = Environment.GetEnvironmentVariable("Admin__Name")
                ?? Environment.GetEnvironmentVariable("Admin:Name")
                ?? configuration["Admin:Name"]
                ?? configuration["Admin__Name"]
                ?? "System Administrator";

            var logger = serviceProvider.GetRequiredService<Microsoft.Extensions.Logging.ILogger<AppDbContext>>();

            if (!string.IsNullOrWhiteSpace(adminEmail) && !string.IsNullOrWhiteSpace(adminPassword))
            {
                var existingAdmin = await userManager.FindByEmailAsync(adminEmail);
                if (existingAdmin == null)
                {
                    var admin = new ApplicationUser
                    {
                        UserName = adminEmail,
                        Email = adminEmail,
                        FullName = adminName,
                        Role = "Admin",
                        IsActive = true,
                        EmailConfirmed = true,
                        CreatedAt = DateTime.UtcNow
                    };

                    var result = await userManager.CreateAsync(admin, adminPassword);
                    if (result.Succeeded)
                    {
                        await userManager.AddToRoleAsync(admin, "Admin");
                        logger.LogInformation("Admin user {Email} created successfully.", adminEmail);
                    }
                    else
                    {
                        var errors = string.Join("; ", result.Errors.Select(e => $"{e.Code}: {e.Description}"));
                        logger.LogError("Failed to create admin user {Email}: {Errors}", adminEmail, errors);
                    }
                }
                else
                {
                    if (!existingAdmin.IsActive)
                    {
                        existingAdmin.IsActive = true;
                        await userManager.UpdateAsync(existingAdmin);
                    }
                    if (!await userManager.IsInRoleAsync(existingAdmin, "Admin"))
                    {
                        await userManager.AddToRoleAsync(existingAdmin, "Admin");
                    }
                    if (existingAdmin.Role != "Admin")
                    {
                        existingAdmin.Role = "Admin";
                        await userManager.UpdateAsync(existingAdmin);
                    }

                    var token = await userManager.GeneratePasswordResetTokenAsync(existingAdmin);
                    var resetResult = await userManager.ResetPasswordAsync(existingAdmin, token, adminPassword);
                    if (resetResult.Succeeded)
                    {
                        logger.LogInformation("Admin user {Email} password successfully synchronized.", adminEmail);
                    }
                    else
                    {
                        var errors = string.Join("; ", resetResult.Errors.Select(e => $"{e.Code}: {e.Description}"));
                        logger.LogWarning("Admin password synchronization for {Email}: {Errors}", adminEmail, errors);
                    }
                }
            }
        }
    }
}
