using VDCBD.API.Configs;
using VDCBD.API.Models;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Logging;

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
            string[] roles = { "Admin", "Student", "Instructor", "User" };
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

            var dbContext = serviceProvider.GetRequiredService<AppDbContext>();
            await SeedServicesAsync(dbContext, logger);
            await SeedProjectsAsync(dbContext, logger);
            await SeedFaqsAsync(dbContext, logger);
            await SeedPartnersAsync(dbContext, logger);
            await SeedDashboardDataAsync(dbContext, userManager, roleManager, logger);
        }

        private static async Task SeedServicesAsync(AppDbContext context, Microsoft.Extensions.Logging.ILogger logger)
        {
            if (await context.Services.AnyAsync()) return;

            var services = new List<Service>
            {
                new()
                {
                    Title = "Architectural Design & Revit Modeling",
                    Subtitle = "Modern Space Planning & LOD 100-500",
                    Description = "Modern space planning, 2D/3D visualization, and BNBC-compliant layouts modeled from LOD 100 to 500 in Revit.",
                    Features = "Space planning|2D floor plans|3D exterior rendering|BNBC zoning guidelines",
                    WorkflowSteps = "Client Brief|Concept Design|3D Visualization|Zoning Approval",
                    IconName = "architecture",
                    Category = "Design",
                    DisplayOrder = 1,
                    IsPublished = true,
                    CreatedAt = DateTime.UtcNow
                },
                new()
                {
                    Title = "Structural Engineering & Analysis",
                    Subtitle = "BNBC-compliant Structural Engineering & ETABS",
                    Description = "Detailed safety analysis, BNBC-compliant structural designs, ETABS modeling, and cost-efficient reinforcement drafting.",
                    Features = "Seismic resistance|ETABS analysis|Soil analysis matching|Cost-optimized steel",
                    WorkflowSteps = "Soil Report Review|Load Calculation|ETABS Modeling|Reinforcement Drafting",
                    IconName = "beam",
                    Category = "Structural",
                    DisplayOrder = 2,
                    IsPublished = true,
                    CreatedAt = DateTime.UtcNow
                },
                new()
                {
                    Title = "MEP Coordination & Routing",
                    Subtitle = "Full-Service Mechanical, Electrical & Plumbing",
                    Description = "Full MEP coordination using Revit, routing mechanical ducts, electrical conduits, and plumbing networks to ensure a clash-free installation.",
                    Features = "Mechanical duct routing|Electrical conduit modeling|Plumbing layouts|Navisworks clash detection",
                    WorkflowSteps = "Routing & System Planning|Individual System Layouts|Inter-disciplinary Coordination|Clash Resolution & Delivery",
                    IconName = "settings",
                    Category = "MEP",
                    DisplayOrder = 3,
                    IsPublished = true,
                    CreatedAt = DateTime.UtcNow
                },
                new()
                {
                    Title = "BIM Management & Coordination",
                    Subtitle = "ISO 19650 Compliance & BEP Orchestration",
                    Description = "Professional BIM project management, establishing the BIM Execution Plan (BEP), setting up Common Data Environments (CDE), and workshared models.",
                    Features = "BIM Execution Plan (BEP)|Common Data Environment setup|Clash management & reviews|ISO 19650 compliance",
                    WorkflowSteps = "BEP Setup & Alignment|CDE & Worksharing Init|Regular Coordination Meetings|As-Built Delivery",
                    IconName = "network",
                    Category = "Coordination",
                    DisplayOrder = 4,
                    IsPublished = true,
                    CreatedAt = DateTime.UtcNow
                },
                new()
                {
                    Title = "Interior Design & Space Planning",
                    Subtitle = "Luxury Residential & Commercial Aesthetics",
                    Description = "Modern interior styling, custom furniture designs, ceiling decoration, and bespoke residential/commercial space revamping.",
                    Features = "Bespoke furniture|Lighting plans|Acoustic panels|Modern styling",
                    WorkflowSteps = "Site Measurement|Moodboards|3D Mockups|Material Selection",
                    IconName = "interior",
                    Category = "Interior",
                    DisplayOrder = 5,
                    IsPublished = true,
                    CreatedAt = DateTime.UtcNow
                },
                new()
                {
                    Title = "Quantity Takeoff & Cost Estimation",
                    Subtitle = "BIM-driven Rate Analysis & Comprehensive BOQ",
                    Description = "Advanced material takeoff and construction cost estimation from 2D drawings and 3D BIM models, ensuring accurate budget planning.",
                    Features = "3D model-based takeoffs|Detailed material breakdown|Cost estimations & budget plans|BOQ preparation",
                    WorkflowSteps = "Drawing & Model Review|Quantity Takeoff Extraction|Rate Analysis & Estimating|BOQ Generation & Reporting",
                    IconName = "settings",
                    Category = "Estimation",
                    DisplayOrder = 6,
                    IsPublished = true,
                    CreatedAt = DateTime.UtcNow
                },
                new()
                {
                    Title = "Site Supervision & Quality Control",
                    Subtitle = "Engineering Inspection & Compliance Auditing",
                    Description = "On-site engineering supervision, safety auditing, and design compliance checking to ensure construction matches plans.",
                    Features = "Routine checks|Design compliance check|Contractor work audit|Checklist approvals",
                    WorkflowSteps = "Site Visit Scheduling|Checklist Inspection|Correction Orders|Final Sign-off",
                    IconName = "construction",
                    Category = "Supervision",
                    DisplayOrder = 7,
                    IsPublished = true,
                    CreatedAt = DateTime.UtcNow
                },
                new()
                {
                    Title = "Structural Steel & Rebar Detailing",
                    Subtitle = "Precision Shop Drawings & Bar Bending Schedules",
                    Description = "Precise reinforcement and structural steel modeling and detailing, delivering exact shop drawings and cutting schedules.",
                    Features = "Rebar bending schedules|Steel connection details|Pre-fabrication shop drawings|Material lists",
                    WorkflowSteps = "Detailed Specifications Review|3D Detailing Model Creation|Shop Drawing Generation|Fabricator Sign-off & Quality Audit",
                    IconName = "beam",
                    Category = "Detailing",
                    DisplayOrder = 8,
                    IsPublished = true,
                    CreatedAt = DateTime.UtcNow
                },
                new()
                {
                    Title = "Custom Web & Full-Stack Development",
                    Subtitle = "MERN Stack & ASP.NET Enterprise Systems",
                    Description = "High-performance custom web applications built with modern architectures: Next.js/React, Node.js, Express, MongoDB (MERN) and enterprise backends with ASP.NET Core & C#.",
                    Features = "MERN Stack (React, Node, Express, Mongo)|ASP.NET Core & C# Enterprise APIs|Responsive Next.js & Tailwind/CSS|Cloud Deployment & Docker CI/CD",
                    WorkflowSteps = "Requirement & Wireframing|Architecture & DB Design|Full-Stack Development|Testing & Deployment",
                    IconName = "code",
                    Category = "Web & Software",
                    DisplayOrder = 9,
                    IsPublished = true,
                    CreatedAt = DateTime.UtcNow
                },
                new()
                {
                    Title = "CMS Website Design & Development",
                    Subtitle = "WordPress & Webflow Digital Experiences",
                    Description = "Bespoke visual experiences built on WordPress and Webflow, engineered for lightning speed, SEO dominance, dynamic content management, and effortless client editing.",
                    Features = "Custom WordPress Themes & ACF|Interactive Webflow CMS Websites|Technical SEO & Speed Optimization|Client-Friendly Visual Editor",
                    WorkflowSteps = "Figma UI/UX Mockup|CMS Setup & Modeling|Interactive Build|SEO & Launch",
                    IconName = "cms",
                    Category = "Web & Software",
                    DisplayOrder = 10,
                    IsPublished = true,
                    CreatedAt = DateTime.UtcNow
                },
                new()
                {
                    Title = "Workflow Automation & Systems Integration",
                    Subtitle = "n8n Automation & API Integration",
                    Description = "End-to-end business workflow automation using n8n, connecting CRMs, databases, email services, webhooks, and AI models to eliminate repetitive tasks and streamline operations.",
                    Features = "Custom n8n Pipeline Workflows|Multi-Service REST API Webhooks|CRM & Payment Gateway Sync|AI Agent & Chatbot Integrations",
                    WorkflowSteps = "Process Audit & Mapping|n8n Workflow Engineering|API & Webhook Testing|Monitoring & Automation Rollout",
                    IconName = "automation",
                    Category = "Web & Software",
                    DisplayOrder = 11,
                    IsPublished = true,
                    CreatedAt = DateTime.UtcNow
                }
            };

            await context.Services.AddRangeAsync(services);
            await context.SaveChangesAsync();
            logger.LogInformation("Seeded {Count} website services successfully.", services.Count);
        }

        private static async Task SeedProjectsAsync(AppDbContext context, Microsoft.Extensions.Logging.ILogger logger)
        {
            if (await context.Projects.AnyAsync()) return;

            var projects = new List<Project>
            {
                new()
                {
                    Title = "VDCBD – Corporate Platform & Training LMS",
                    Description = "Full-stack Next.js + ASP.NET Core platform with training enrollment, admin dashboard, project showcase, multi-role auth, Cloudinary media, and SSE-powered AI chatbot.",
                    Category = "custom",
                    ClientName = "Victory Design & Construction BD",
                    Location = "Dhaka, Bangladesh",
                    Status = "Completed",
                    VideoUrl = "https://vdcbd.com",
                    ImageUrl = "https://images.unsplash.com/photo-1460925895917-afdab827c52f?w=800&auto=format&fit=crop&q=80",
                    SecondaryImages = "Next.js 15,ASP.NET Core 9,PostgreSQL,Cloudinary,TailwindCSS",
                    IsPublished = true,
                    IsFeaturedReview = false,
                    CreatedAt = DateTime.UtcNow
                },
                new()
                {
                    Title = "ArchSpace – WordPress Architecture Studio Site",
                    Description = "Pixel-perfect WordPress site with Elementor Pro, custom ACF project gallery, multilingual support, and sub-2s LCP score.",
                    Category = "cms",
                    ClientName = "ArchSpace Consultancy",
                    Location = "Dhaka, Bangladesh",
                    Status = "Completed",
                    VideoUrl = "https://archspace.com.bd",
                    ImageUrl = "https://images.unsplash.com/photo-1486325212027-8081e485255e?w=800&auto=format&fit=crop&q=80",
                    SecondaryImages = "WordPress,Elementor Pro,ACF,WPML,WooCommerce",
                    IsPublished = true,
                    IsFeaturedReview = false,
                    CreatedAt = DateTime.UtcNow
                },
                new()
                {
                    Title = "LeadFlow – n8n CRM & WhatsApp Automation Pipeline",
                    Description = "Self-hosted n8n workflow: lead capture → CRM entry → automated WhatsApp & email follow-up → Airtable reporting. Reduced manual data entry by 90%.",
                    Category = "automation",
                    ClientName = "Real Estate Firm (NDA)",
                    Location = "Dhaka, Bangladesh",
                    Status = "Completed",
                    VideoUrl = "",
                    ImageUrl = "https://images.unsplash.com/photo-1551288049-bebda4e38f71?w=800&auto=format&fit=crop&q=80",
                    SecondaryImages = "n8n,WhatsApp API,Airtable,Make.com,OpenAI",
                    IsPublished = true,
                    IsFeaturedReview = false,
                    CreatedAt = DateTime.UtcNow
                },
                new()
                {
                    Title = "ShopDhaka – Multi-Vendor E-Commerce Platform",
                    Description = "MERN stack multi-vendor marketplace with Stripe & bKash payment gateway, vendor onboarding, real-time order tracking, and admin analytics.",
                    Category = "custom",
                    ClientName = "ShopDhaka Ltd.",
                    Location = "Dhaka, Bangladesh",
                    Status = "Completed",
                    VideoUrl = "",
                    ImageUrl = "https://images.unsplash.com/photo-1556742044-3c52d6e88c62?w=800&auto=format&fit=crop&q=80",
                    SecondaryImages = "React,Node.js,MongoDB,Stripe,bKash API",
                    IsPublished = true,
                    IsFeaturedReview = false,
                    CreatedAt = DateTime.UtcNow
                },
                new()
                {
                    Title = "BrightPath Academy – School Management Portal",
                    Description = "WordPress + Tutor LMS portal for 1,200+ students: online admissions, result publication, noticeboard, attendance tracker, and parent portal.",
                    Category = "cms",
                    ClientName = "BrightPath International School",
                    Location = "Chittagong, Bangladesh",
                    Status = "Completed",
                    VideoUrl = "https://brightpathacademy.edu.bd",
                    ImageUrl = "https://images.unsplash.com/photo-1580582932707-520aed937b7b?w=800&auto=format&fit=crop&q=80",
                    SecondaryImages = "WordPress,Tutor LMS,BuddyPress,WooCommerce,SEO",
                    IsPublished = true,
                    IsFeaturedReview = false,
                    CreatedAt = DateTime.UtcNow
                },
                new()
                {
                    Title = "TenderAlert – Automated Government Tender Monitor",
                    Description = "Python + n8n scraper that monitors e-GP portal, parses tender notices, and pushes daily Telegram + email digests filtered by category and budget.",
                    Category = "automation",
                    ClientName = "Construction Consortium (NDA)",
                    Location = "Dhaka, Bangladesh",
                    Status = "Completed",
                    VideoUrl = "",
                    ImageUrl = "https://images.unsplash.com/photo-1563986768609-322da13575f3?w=800&auto=format&fit=crop&q=80",
                    SecondaryImages = "Python,n8n,Telegram Bot API,PostgreSQL,Puppeteer",
                    IsPublished = true,
                    IsFeaturedReview = false,
                    CreatedAt = DateTime.UtcNow
                }
            };

            await context.Projects.AddRangeAsync(projects);
            await context.SaveChangesAsync();
            logger.LogInformation("Seeded {Count} web development projects successfully.", projects.Count);
        }

        private static async Task SeedFaqsAsync(AppDbContext context, Microsoft.Extensions.Logging.ILogger logger)
        {
            if (await context.Faqs.AnyAsync()) return;

            var faqs = new List<Faq>
            {
                new()
                {
                    Question = "What services does Victory Design & Construction offer?",
                    Answer = "We offer a wide range of engineering and construction solutions, including architectural design, structural engineering & analysis, MEP coordination, interior design, quantity takeoff, and project supervision.",
                    DisplayOrder = 1,
                    IsPublished = true,
                    CreatedAt = DateTime.UtcNow
                },
                new()
                {
                    Question = "Do you comply with Bangladesh National Building Code (BNBC)?",
                    Answer = "Yes, absolutely. All our structural designs, architectural layouts, and engineering calculations are strictly compliant with the latest BNBC codes and municipal guidelines to ensure ultimate safety and approval.",
                    DisplayOrder = 2,
                    IsPublished = true,
                    CreatedAt = DateTime.UtcNow
                },
                new()
                {
                    Question = "Can I get a custom interior design package for my space?",
                    Answer = "Yes! We specialize in custom luxury interior design for both residential and commercial spaces. Our design package includes detailed 2D layouts, 3D renderings, and material specifications suited to your budget.",
                    DisplayOrder = 3,
                    IsPublished = true,
                    CreatedAt = DateTime.UtcNow
                },
                new()
                {
                    Question = "How do we get started with a new construction project?",
                    Answer = "You can schedule a consultation with our engineers directly via our contact page. We will assess your requirements, conduct a site survey, and prepare a detailed cost estimation and project blueprint for you.",
                    DisplayOrder = 4,
                    IsPublished = true,
                    CreatedAt = DateTime.UtcNow
                }
            };

            await context.Faqs.AddRangeAsync(faqs);
            await context.SaveChangesAsync();
            logger.LogInformation("Seeded {Count} FAQs successfully.", faqs.Count);
        }

        private static async Task SeedPartnersAsync(AppDbContext context, Microsoft.Extensions.Logging.ILogger logger)
        {
            if (await context.Partners.AnyAsync()) return;

            var partners = new List<Partner>
            {
                // Corporate Alliances ("Supported & Trusted By")
                new()
                {
                    Name = "Bangladesh Highways Authority",
                    NameBn = "বাংলাদেশ হাইওয়ে কর্তৃপক্ষ",
                    RoleOrSector = "Govt Infrastructure",
                    RoleOrSectorBn = "সরকারি অবকাঠামো",
                    Category = "Corporate",
                    ImageUrl = "/logo-transparent.png",
                    DisplayOrder = 1,
                    IsActive = true,
                    CreatedAt = DateTime.UtcNow
                },
                new()
                {
                    Name = "Dhanmondi Developers",
                    NameBn = "ধানমন্ডি ডেভেলপারস",
                    RoleOrSector = "Real Estate & Housing",
                    RoleOrSectorBn = "রিয়েল এস্টেট ও হাউজিং",
                    Category = "Corporate",
                    ImageUrl = "/logo-transparent.png",
                    DisplayOrder = 2,
                    IsActive = true,
                    CreatedAt = DateTime.UtcNow
                },
                new()
                {
                    Name = "Cumilla Trade Center",
                    NameBn = "কুমিল্লা ট্রেড সেন্টার",
                    RoleOrSector = "Commercial Complex",
                    RoleOrSectorBn = "কমার্শিয়াল কমপ্লেক্স",
                    Category = "Corporate",
                    ImageUrl = "/logo-transparent.png",
                    DisplayOrder = 3,
                    IsActive = true,
                    CreatedAt = DateTime.UtcNow
                },
                new()
                {
                    Name = "Dhaka Urban Housing Co",
                    NameBn = "ঢাকা আরবান হাউজিং",
                    RoleOrSector = "Urban Residential",
                    RoleOrSectorBn = "আর্বান রেসিডেন্সিয়াল",
                    Category = "Corporate",
                    ImageUrl = "/logo-transparent.png",
                    DisplayOrder = 4,
                    IsActive = true,
                    CreatedAt = DateTime.UtcNow
                },
                new()
                {
                    Name = "Apex Steel & Concrete",
                    NameBn = "অ্যাপেক্স স্টিল ও কনক্রিট",
                    RoleOrSector = "Industrial Material",
                    RoleOrSectorBn = "ইন্ডাস্ট্রিয়াল ম্যাটেরিয়াল",
                    Category = "Corporate",
                    ImageUrl = "/logo-transparent.png",
                    DisplayOrder = 5,
                    IsActive = true,
                    CreatedAt = DateTime.UtcNow
                },
                new()
                {
                    Name = "Meghna Infrastructure Ltd",
                    NameBn = "মেঘনা ইনফ্রাস্ট্রাকচার লি.",
                    RoleOrSector = "Heavy Civil Works",
                    RoleOrSectorBn = "হেভি সিভিল ওয়ার্কস",
                    Category = "Corporate",
                    ImageUrl = "/logo-transparent.png",
                    DisplayOrder = 6,
                    IsActive = true,
                    CreatedAt = DateTime.UtcNow
                },

                // Team Leadership Partners ("Our Key Partners")
                new()
                {
                    Name = "Engr. Zahidul Islam",
                    NameBn = "ইঞ্জি. জাহিদুল ইসলাম",
                    RoleOrSector = "Founder & Project Director",
                    RoleOrSectorBn = "প্রতিষ্ঠাতা ও প্রজেক্ট ডিরেক্টর",
                    Department = "Executive Leadership",
                    DepartmentBn = "নির্বাহী নেতৃত্ব",
                    Specialty = "Project Management & Construction Direction",
                    SpecialtyBn = "প্রজেক্ট ম্যানেজমেন্ট ও কনস্ট্রাকশন নির্দেশনা",
                    ImageUrl = "/partners/Engr. Zahidul Islam.png",
                    LinkedinUrl = "https://www.linkedin.com/in/engr-zahidul-islam-a83581434/",
                    Email = "zahidulislamshovo@gmail.com",
                    Level = "director",
                    Category = "Team",
                    DisplayOrder = 1,
                    IsActive = true,
                    CreatedAt = DateTime.UtcNow
                },
                // new()
                // {
                //     Name = "Mahmodul Hoque Misho",
                //     NameBn = "মাহমুদুল হক মিশো",
                //     RoleOrSector = "Founder & Design Director",
                //     RoleOrSectorBn = "প্রতিষ্ঠাতা ও ডিজাইন ডিরেক্টর",
                //     Department = "Executive Leadership",
                //     DepartmentBn = "নির্বাহী নেতৃত্ব",
                //     Specialty = "CAD & BIM (Civil)",
                //     SpecialtyBn = "ক্যাড ও বিআইএম (সিভিল)",
                //     ImageUrl = "/partners/Mahmodul Hoque Misho.jpg",
                //     LinkedinUrl = "https://www.linkedin.com/in/mahmodul-hoque-790a1519a/",
                //     Email = "mahmodulhoque25@gmail.com",
                //     Level = "founder",
                //     Category = "Team",
                //     DisplayOrder = 2,
                //     IsActive = true,
                //     CreatedAt = DateTime.UtcNow
                // },
                new()
                {
                    Name = "Tushar Ahammed Khan",
                    NameBn = "তুষার আহমেদ খান",
                    RoleOrSector = "Head of Business Development",
                    RoleOrSectorBn = "হেড অব বিজনেস ডেভেলপমেন্ট",
                    Department = "Executive Leadership",
                    DepartmentBn = "নির্বাহী নেতৃত্ব",
                    Specialty = "Business Development & Strategic Growth",
                    SpecialtyBn = "বিজনেস ডেভেলপমেন্ট ও স্ট্র্যাটেজিক গ্রোথ",
                    ImageUrl = "/partners/Tushar Ahammed Khan.jpg",
                    LinkedinUrl = "https://www.linkedin.com/in/toshar-ahammed-khan-03b7a5365/",
                    Email = "Khantoshar626@gmail.com",
                    Level = "director",
                    Category = "Team",
                    DisplayOrder = 3,
                    IsActive = true,
                    CreatedAt = DateTime.UtcNow
                },
                new()
                {
                    Name = "Md. Nazmul Hasan",
                    NameBn = "মোঃ নাজমুল হাসান",
                    RoleOrSector = "Sr. Architect",
                    RoleOrSectorBn = "সিনিয়র আর্কিটেক্ট",
                    Department = "Engineering & Design",
                    DepartmentBn = "ইঞ্জিনিয়ারিং ও ডিজাইন",
                    Specialty = "Architectural Design & Space Planning",
                    SpecialtyBn = "আর্কিটেকচারাল ডিজাইন ও স্পেস প্ল্যানিং",
                    ImageUrl = "/partners/Md. Nazmul Hasan.jpeg",
                    LinkedinUrl = "https://www.linkedin.com/in/md-nazmul-hasan-54a396204/",
                    Email = "zahidulislamshovo@gmail.com",
                    Level = "engineer",
                    Category = "Team",
                    DisplayOrder = 4,
                    IsActive = true,
                    CreatedAt = DateTime.UtcNow
                },
                new()
                {
                    Name = "Md. Tanvir Ahmed Ratul",
                    NameBn = "মোঃ তানভীর আহমেদ রাতুল",
                    RoleOrSector = "Lead Designer & Trainer",
                    RoleOrSectorBn = "লিড ডিজাইনার ও ট্রেইনার",
                    Department = "Engineering & Design",
                    DepartmentBn = "ইঞ্জিনিয়ারিং ও ডিজাইন",
                    Specialty = "3D Visualization & CAD/BIM Training",
                    SpecialtyBn = "3D ভিজ্যুয়ালাইজেশন ও ক্যাড/বিআইএম প্রশিক্ষণ",
                    ImageUrl = "/partners/MD. TANVIR AHMED RATUL.jpeg",
                    LinkedinUrl = "https://www.linkedin.com/in/md-tanvir-ahmed-ratul-02b7332b2",
                    Email = "mdtanvirahmedratul376@gmail.com",
                    Level = "engineer",
                    Category = "Team",
                    DisplayOrder = 5,
                    IsActive = true,
                    CreatedAt = DateTime.UtcNow
                },
                new()
                {
                    Name = "Md. Maruf Sarker",
                    NameBn = "মোঃ মারুফ সরকার",
                    RoleOrSector = "Software Engineer",
                    RoleOrSectorBn = "সফটওয়্যার ইঞ্জিনিয়ার",
                    Department = "Software & Technology",
                    DepartmentBn = "সফটওয়্যার ও প্রযুক্তি",
                    Specialty = "Full-Stack Web, AI & DevOps",
                    SpecialtyBn = "ফুল-স্ট্যাক ওয়েব, এআই ও ডেভঅপ্স",
                    ImageUrl = "/partners/Md. Maruf Sarker.png",
                    LinkedinUrl = "https://www.linkedin.com/in/mdmarufsarker/",
                    Email = "marufsarker.work@gmail.com",
                    Level = "engineer",
                    Category = "Team",
                    DisplayOrder = 6,
                    IsActive = true,
                    CreatedAt = DateTime.UtcNow
                },
                new()
                {
                    Name = "Lailo Akter",
                    NameBn = "লাইলো আক্তার",
                    RoleOrSector = "Quantity Surveyor (QS)",
                    RoleOrSectorBn = "কোয়ান্টিটি সার্ভেয়ার (QS)",
                    Department = "Estimation & Surveying",
                    DepartmentBn = "এস্টিমেশন ও সার্ভেয়িং",
                    Specialty = "Cost Estimation & Quantity Surveying",
                    SpecialtyBn = "কস্ট এস্টিমেশন ও পরিমাণ জরিপ",
                    ImageUrl = "/partners/Female.png",
                    LinkedinUrl = "https://www.linkedin.com/in/lailo-akter-7a9675337",
                    Email = "lailoakter13@gmail.com",
                    Level = "surveyor",
                    Category = "Team",
                    DisplayOrder = 7,
                    IsActive = true,
                    CreatedAt = DateTime.UtcNow
                }
            };

            await context.Partners.AddRangeAsync(partners);
            await context.SaveChangesAsync();
            logger.LogInformation("Seeded {Count} partners successfully.", partners.Count);
        }

        private static async Task SeedDashboardDataAsync(
            AppDbContext context,
            UserManager<ApplicationUser> userManager,
            RoleManager<IdentityRole> roleManager,
            Microsoft.Extensions.Logging.ILogger logger)
        {
            var now = DateTime.UtcNow;

            // 1. Ensure Admin Profile Picture is set
            var adminUser = await userManager.FindByEmailAsync("admin@vdcbd.com") 
                ?? await context.Users.FirstOrDefaultAsync(u => u.Role == "Admin");
            if (adminUser != null && string.IsNullOrEmpty(adminUser.ProfilePictureUrl))
            {
                adminUser.ProfilePictureUrl = "/partners/Md. Maruf Sarker.png";
                await userManager.UpdateAsync(adminUser);
                logger.LogInformation("Updated admin profile picture with official partner asset.");
            }

            // 2. Seed Team Member & Reference Users with phones, roles, and photos
            var userSeeds = new[]
            {
                ("shahriar@gmail.com", "Shahriar Rahman", "+8801712345678", "Student", true, "/partners/Md. Maruf Sarker.png", -18),
                ("farzana@gmail.com", "Farzana Nawar", "+8801812345678", "Student", true, "/partners/Female.png", -20),
                ("mehedi@gmail.com", "Mehedi Khan", null, "Instructor", true, null, -22),
                ("tanzila@gmail.com", "Tanzila Akter", "+8801678954321", "Student", false, null, -33),
                ("asif@gmail.com", "Asif Rahman", "+8801722334455", "Admin", true, "/partners/Engr. Zahidul Islam.png", -41),
                ("nusrat@gmail.com", "Nusrat Jahan", null, "Student", true, null, -43),
                ("rifat@gmail.com", "Rifat Hasan", "+8801833445566", "Student", true, null, -49),
                ("lamia@gmail.com", "Lamia Rahman", null, "Instructor", true, "/partners/Female.png", -56),
                ("shahriar@vdcbd.com", "Shahriar Rahman", "+8801712345678", "Student", true, "/partners/Md. Maruf Sarker.png", -2),
                ("farzana@vdcbd.com", "Farzana Nawar", "+8801812345678", "Student", true, "/partners/Female.png", -5),
                ("hasan@vdcbd.com", "Hasan Mahmud", "+8801700112233", "Student", true, "/partners/Md. Maruf Sarker.png", -25),
                ("arif@vdcbd.com", "Ariful Islam", "+8801811223344", "Student", true, "/partners/MD. TANVIR AHMED RATUL.jpeg", -18),
                ("tasnim@vdcbd.com", "Tasnim Zubaida", "+8801911223344", "Student", true, "/partners/Female.png", -13),
                ("raihan@vdcbd.com", "Raihan Kabir", "+8801511223344", "Student", true, "/partners/Engr. Zahidul Islam.png", -8),
                ("fariha@vdcbd.com", "Fariha Tabassum", "+8801611223344", "Student", true, "/partners/Female.png", -4),
                ("shakil@vdcbd.com", "Shakil Ahmed", "+8801311223344", "Student", true, "/partners/MD. TANVIR AHMED RATUL.jpeg", -1),
            };

            var studentUsers = new Dictionary<string, ApplicationUser>();
            foreach (var (email, name, phone, role, isActive, pic, daysAgo) in userSeeds)
            {
                var user = await userManager.FindByEmailAsync(email);
                if (user == null)
                {
                    user = new ApplicationUser
                    {
                        UserName = email,
                        Email = email,
                        FullName = name,
                        PhoneNumber = phone,
                        ProfilePictureUrl = pic,
                        Role = role,
                        IsActive = isActive,
                        EmailConfirmed = true,
                        CreatedAt = DateTime.SpecifyKind(now.AddDays(daysAgo), DateTimeKind.Utc)
                    };
                    var res = await userManager.CreateAsync(user, "User@12345");
                    if (res.Succeeded)
                    {
                        if (!await roleManager.RoleExistsAsync(role))
                        {
                            await roleManager.CreateAsync(new IdentityRole(role));
                        }
                        await userManager.AddToRoleAsync(user, role);
                    }
                }
                else
                {
                    var updated = false;
                    if (string.IsNullOrEmpty(user.ProfilePictureUrl) && !string.IsNullOrEmpty(pic))
                    {
                        user.ProfilePictureUrl = pic;
                        updated = true;
                    }
                    if (string.IsNullOrEmpty(user.PhoneNumber) && !string.IsNullOrEmpty(phone))
                    {
                        user.PhoneNumber = phone;
                        updated = true;
                    }
                    if (user.Role != role)
                    {
                        user.Role = role;
                        updated = true;
                        var currentRoles = await userManager.GetRolesAsync(user);
                        await userManager.RemoveFromRolesAsync(user, currentRoles);
                        if (!await roleManager.RoleExistsAsync(role))
                        {
                            await roleManager.CreateAsync(new IdentityRole(role));
                        }
                        await userManager.AddToRoleAsync(user, role);
                    }
                    if (user.IsActive != isActive)
                    {
                        user.IsActive = isActive;
                        updated = true;
                    }
                    if (updated)
                    {
                        await userManager.UpdateAsync(user);
                    }
                }
                studentUsers[email] = user;
            }

            // 3. Seed Courses with authentic Cover Photos & Draft course
            var courseTitles = new[]
            {
                ("AutoCAD for Civil Engineers", 3500m, "https://images.unsplash.com/photo-1581092160607-ee22621dd758?w=800&auto=format&fit=crop&q=80", "Engr. Zahidul Islam", true),
                ("Interior Design Fundamentals", 2800m, "https://images.unsplash.com/photo-1618221195710-dd6b41faaea6?w=800&auto=format&fit=crop&q=80", "Engr. Zahidul Islam", true),
                ("Project Management in Construction", 4200m, "https://images.unsplash.com/photo-1541888946425-d81bb19240f5?w=800&auto=format&fit=crop&q=80", "Engr. Zahidul Islam", true),
                ("Revit Architecture complete course", 3000m, "https://images.unsplash.com/photo-1512917774080-9991f1c4c750?w=800&auto=format&fit=crop&q=80", "Engr. Zahidul Islam", true),
                ("Structural Design Basics", 2500m, "https://images.unsplash.com/photo-1503387762-592deb58ef4e?w=800&auto=format&fit=crop&q=80", "Engr. Zahidul Islam", true),
                ("BIM for Infrastructure", 3500m, "https://images.unsplash.com/photo-1503387762-592deb58ef4e?w=800&auto=format&fit=crop&q=80", "Engr. M. Rahman", false),
            };

            var courses = new Dictionary<string, Course>();
            foreach (var (title, price, coverUrl, instructor, isPublished) in courseTitles)
            {
                var course = await context.Courses.FirstOrDefaultAsync(c => c.Title == title);
                if (course == null)
                {
                    course = new Course
                    {
                        Title = title,
                        Description = $"{title} practical industry masterclass designed by VDCBD engineers. Covers 2D drafting, 3D modeling, site planning, and professional standards.",
                        Price = price,
                        InstructorName = instructor,
                        ThumbnailUrl = coverUrl,
                        IsPublished = isPublished,
                        CreatedAt = DateTimeOffset.UtcNow.AddDays(-15)
                    };
                    context.Courses.Add(course);
                }
                else
                {
                    if (string.IsNullOrEmpty(course.ThumbnailUrl)) course.ThumbnailUrl = coverUrl;
                    if (string.IsNullOrEmpty(course.InstructorName)) course.InstructorName = instructor;
                    context.Courses.Update(course);
                }
                courses[title] = course;
            }
            await context.SaveChangesAsync();

            // 3.1. Seed Authentic Course Curriculum (Modules, VideoLessons, Resources)
            const string availableVideoUrl = "https://res.cloudinary.com/xzsuxq8o/video/upload/v1793042211/vdcbd/videos/engineers_roeyve.mp4";
            const string availableVideoPublicId = "vdcbd/videos/engineers_roeyve";

            // Ensure all existing video lessons point to the verified Cloudinary video asset
            var existingLessons = await context.VideoLessons.ToListAsync();
            foreach (var lesson in existingLessons)
            {
                lesson.VideoUrl = availableVideoUrl;
                lesson.VideoPublicId = availableVideoPublicId;
            }
            if (existingLessons.Count > 0)
            {
                await context.SaveChangesAsync();
            }

            // Seed curriculum for AutoCAD for Civil Engineers if missing
            if (courses.TryGetValue("AutoCAD for Civil Engineers", out var autocad) && !await context.CourseModules.AnyAsync(m => m.CourseId == autocad.Id))
            {
                var m1 = new CourseModule
                {
                    CourseId = autocad.Id,
                    Title = "Module 01 — Introduction to AutoCAD Interface",
                    Description = "Workspace setup, navigation tools, drawing limits, and standard units.",
                    Order = 1,
                    IsPublished = true,
                    CreatedAt = DateTime.UtcNow.AddDays(-14),
                    VideoLessons = new List<VideoLesson>
                    {
                        new() { Title = "AutoCAD Interface & Navigation", VideoUrl = availableVideoUrl, VideoPublicId = availableVideoPublicId, DurationInSeconds = 720, Order = 1, IsPublished = true, CreatedAt = DateTime.UtcNow.AddDays(-14) },
                        new() { Title = "Units, Limits & Coordinate Systems", VideoUrl = availableVideoUrl, VideoPublicId = availableVideoPublicId, DurationInSeconds = 840, Order = 2, IsPublished = true, CreatedAt = DateTime.UtcNow.AddDays(-14) },
                        new() { Title = "Basic Drawing Commands (Line, Circle, Arc)", VideoUrl = availableVideoUrl, VideoPublicId = availableVideoPublicId, DurationInSeconds = 960, Order = 3, IsPublished = true, CreatedAt = DateTime.UtcNow.AddDays(-14) },
                    },
                    ResourceLinks = new List<ResourceLink>
                    {
                        new() { Title = "AutoCAD Shortcut Guide.pdf", Url = "https://vdcbd.com/resources/autocad-shortcuts.pdf", Type = "PDF", CreatedAt = DateTime.UtcNow.AddDays(-14) },
                        new() { Title = "Civil Drawing Template.dwg", Url = "https://vdcbd.com/resources/civil-template.dwg", Type = "Other", CreatedAt = DateTime.UtcNow.AddDays(-14) },
                    }
                };

                var m2 = new CourseModule
                {
                    CourseId = autocad.Id,
                    Title = "Module 02 — 2D Drawing Fundamentals & Layers",
                    Description = "Object manipulation, trimming, offsetting, fillet, and professional layer management.",
                    Order = 2,
                    IsPublished = true,
                    CreatedAt = DateTime.UtcNow.AddDays(-13),
                    VideoLessons = new List<VideoLesson>
                    {
                        new() { Title = "Modify Tools (Trim, Extend, Offset, Fillet)", VideoUrl = availableVideoUrl, VideoPublicId = availableVideoPublicId, DurationInSeconds = 900, Order = 1, IsPublished = true, CreatedAt = DateTime.UtcNow.AddDays(-13) },
                        new() { Title = "Layers, Line Types & Line Weights", VideoUrl = availableVideoUrl, VideoPublicId = availableVideoPublicId, DurationInSeconds = 1050, Order = 2, IsPublished = true, CreatedAt = DateTime.UtcNow.AddDays(-13) },
                        new() { Title = "Dimensioning & Text Annotation Standards", VideoUrl = availableVideoUrl, VideoPublicId = availableVideoPublicId, DurationInSeconds = 980, Order = 3, IsPublished = true, CreatedAt = DateTime.UtcNow.AddDays(-13) },
                    },
                    ResourceLinks = new List<ResourceLink>
                    {
                        new() { Title = "Practice Drawing Exercise.pdf", Url = "https://vdcbd.com/resources/autocad-exercise-01.pdf", Type = "PDF", CreatedAt = DateTime.UtcNow.AddDays(-13) },
                    }
                };

                var m3 = new CourseModule
                {
                    CourseId = autocad.Id,
                    Title = "Module 03 — Architectural Floor Plans & Sections",
                    Description = "Complete residential architectural floor plan drafting and section detailing.",
                    Order = 3,
                    IsPublished = true,
                    CreatedAt = DateTime.UtcNow.AddDays(-12),
                    VideoLessons = new List<VideoLesson>
                    {
                        new() { Title = "Drafting Ground Floor Wall Layout", VideoUrl = availableVideoUrl, VideoPublicId = availableVideoPublicId, DurationInSeconds = 1200, Order = 1, IsPublished = true, CreatedAt = DateTime.UtcNow.AddDays(-12) },
                        new() { Title = "Placing Doors, Windows & Custom Blocks", VideoUrl = availableVideoUrl, VideoPublicId = availableVideoPublicId, DurationInSeconds = 1100, Order = 2, IsPublished = true, CreatedAt = DateTime.UtcNow.AddDays(-12) },
                    },
                    ResourceLinks = new List<ResourceLink>
                    {
                        new() { Title = "Sample Architectural Plans.zip", Url = "https://vdcbd.com/resources/sample-plans.zip", Type = "ZIP", CreatedAt = DateTime.UtcNow.AddDays(-12) },
                    }
                };

                context.CourseModules.AddRange(m1, m2, m3);
                await context.SaveChangesAsync();
            }

            // Seed curriculum for Interior Design Fundamentals if missing
            if (courses.TryGetValue("Interior Design Fundamentals", out var interior) && !await context.CourseModules.AnyAsync(m => m.CourseId == interior.Id))
            {
                var i1 = new CourseModule
                {
                    CourseId = interior.Id,
                    Title = "Module 01 — Spatial Planning & Human Ergonomics",
                    Description = "Fundamentals of residential interior layout, anthropometrics, and flow circulation.",
                    Order = 1,
                    IsPublished = true,
                    CreatedAt = DateTime.UtcNow.AddDays(-12),
                    VideoLessons = new List<VideoLesson>
                    {
                        new() { Title = "Elements of Interior Space & Circulation", VideoUrl = availableVideoUrl, VideoPublicId = availableVideoPublicId, DurationInSeconds = 780, Order = 1, IsPublished = true, CreatedAt = DateTime.UtcNow.AddDays(-12) },
                        new() { Title = "Color Psychology & Natural Lighting", VideoUrl = availableVideoUrl, VideoPublicId = availableVideoPublicId, DurationInSeconds = 920, Order = 2, IsPublished = true, CreatedAt = DateTime.UtcNow.AddDays(-12) },
                    },
                    ResourceLinks = new List<ResourceLink>
                    {
                        new() { Title = "Residential Space Planning Guidelines.pdf", Url = "https://vdcbd.com/resources/interior-guidelines.pdf", Type = "PDF", CreatedAt = DateTime.UtcNow.AddDays(-12) },
                    }
                };

                var i2 = new CourseModule
                {
                    CourseId = interior.Id,
                    Title = "Module 02 — Materials, Finishes & Custom Millwork",
                    Description = "Flooring, wall treatments, ceiling soffits, and custom cabinetry joinery.",
                    Order = 2,
                    IsPublished = true,
                    CreatedAt = DateTime.UtcNow.AddDays(-11),
                    VideoLessons = new List<VideoLesson>
                    {
                        new() { Title = "Flooring, Wall Finishes & Acoustic Materials", VideoUrl = availableVideoUrl, VideoPublicId = availableVideoPublicId, DurationInSeconds = 860, Order = 1, IsPublished = true, CreatedAt = DateTime.UtcNow.AddDays(-11) },
                        new() { Title = "Custom Joinery & Millwork Detailing", VideoUrl = availableVideoUrl, VideoPublicId = availableVideoPublicId, DurationInSeconds = 1020, Order = 2, IsPublished = true, CreatedAt = DateTime.UtcNow.AddDays(-11) },
                    },
                    ResourceLinks = new List<ResourceLink>
                    {
                        new() { Title = "Material Specifications Master.pdf", Url = "https://vdcbd.com/resources/material-specs.pdf", Type = "PDF", CreatedAt = DateTime.UtcNow.AddDays(-11) },
                    }
                };

                var i3 = new CourseModule
                {
                    CourseId = interior.Id,
                    Title = "Module 03 — 3D Presentation & Lighting Layouts",
                    Description = "Reflected ceiling plans, lighting fixture schedules, and client moodboard creation.",
                    Order = 3,
                    IsPublished = true,
                    CreatedAt = DateTime.UtcNow.AddDays(-10),
                    VideoLessons = new List<VideoLesson>
                    {
                        new() { Title = "Reflected Ceiling Plans & Electrical Fixture Legends", VideoUrl = availableVideoUrl, VideoPublicId = availableVideoPublicId, DurationInSeconds = 900, Order = 1, IsPublished = true, CreatedAt = DateTime.UtcNow.AddDays(-10) },
                        new() { Title = "Concept Moodboards & Client Presentation", VideoUrl = availableVideoUrl, VideoPublicId = availableVideoPublicId, DurationInSeconds = 840, Order = 2, IsPublished = true, CreatedAt = DateTime.UtcNow.AddDays(-10) },
                    },
                    ResourceLinks = new List<ResourceLink>
                    {
                        new() { Title = "Sample Interior Moodboard.zip", Url = "https://vdcbd.com/resources/interior-moodboard.zip", Type = "ZIP", CreatedAt = DateTime.UtcNow.AddDays(-10) },
                    }
                };

                context.CourseModules.AddRange(i1, i2, i3);
                await context.SaveChangesAsync();
            }

            // Seed curriculum for Project Management in Construction if missing
            if (courses.TryGetValue("Project Management in Construction", out var projMgmt) && !await context.CourseModules.AnyAsync(m => m.CourseId == projMgmt.Id))
            {
                var p1 = new CourseModule
                {
                    CourseId = projMgmt.Id,
                    Title = "Module 01 — Project Lifecycle & WBS Formulation",
                    Description = "Project initiation charter, stakeholder alignment, and work breakdown structures.",
                    Order = 1,
                    IsPublished = true,
                    CreatedAt = DateTime.UtcNow.AddDays(-11),
                    VideoLessons = new List<VideoLesson>
                    {
                        new() { Title = "Project Initiation & Work Breakdown Structure", VideoUrl = availableVideoUrl, VideoPublicId = availableVideoPublicId, DurationInSeconds = 800, Order = 1, IsPublished = true, CreatedAt = DateTime.UtcNow.AddDays(-11) },
                        new() { Title = "Stakeholder Communication & Statutory Approvals", VideoUrl = availableVideoUrl, VideoPublicId = availableVideoPublicId, DurationInSeconds = 750, Order = 2, IsPublished = true, CreatedAt = DateTime.UtcNow.AddDays(-11) },
                    },
                    ResourceLinks = new List<ResourceLink>
                    {
                        new() { Title = "Project Charter & WBS Framework.pdf", Url = "https://vdcbd.com/resources/project-charter.pdf", Type = "PDF", CreatedAt = DateTime.UtcNow.AddDays(-11) },
                    }
                };

                var p2 = new CourseModule
                {
                    CourseId = projMgmt.Id,
                    Title = "Module 02 — Construction Scheduling & CPM Analysis",
                    Description = "Activity duration estimation, critical path method, lead-lag, and float management.",
                    Order = 2,
                    IsPublished = true,
                    CreatedAt = DateTime.UtcNow.AddDays(-10),
                    VideoLessons = new List<VideoLesson>
                    {
                        new() { Title = "Activity Sequencing & Precedence Diagrams", VideoUrl = availableVideoUrl, VideoPublicId = availableVideoPublicId, DurationInSeconds = 950, Order = 1, IsPublished = true, CreatedAt = DateTime.UtcNow.AddDays(-10) },
                        new() { Title = "Critical Path Method (CPM) & Float Tracking", VideoUrl = availableVideoUrl, VideoPublicId = availableVideoPublicId, DurationInSeconds = 1100, Order = 2, IsPublished = true, CreatedAt = DateTime.UtcNow.AddDays(-10) },
                    },
                    ResourceLinks = new List<ResourceLink>
                    {
                        new() { Title = "Project Schedule Template.mpp", Url = "https://vdcbd.com/resources/schedule-template.mpp", Type = "Other", CreatedAt = DateTime.UtcNow.AddDays(-10) },
                    }
                };

                var p3 = new CourseModule
                {
                    CourseId = projMgmt.Id,
                    Title = "Module 03 — Cost Control, QA/QC & Safety Standards",
                    Description = "Earned value management, cost tracking, site QA/QC procedures, and safety compliance.",
                    Order = 3,
                    IsPublished = true,
                    CreatedAt = DateTime.UtcNow.AddDays(-9),
                    VideoLessons = new List<VideoLesson>
                    {
                        new() { Title = "Earned Value Management (EVM) & Budget Monitoring", VideoUrl = availableVideoUrl, VideoPublicId = availableVideoPublicId, DurationInSeconds = 1050, Order = 1, IsPublished = true, CreatedAt = DateTime.UtcNow.AddDays(-9) },
                        new() { Title = "Site Safety Protocols & BNBC Compliance", VideoUrl = availableVideoUrl, VideoPublicId = availableVideoPublicId, DurationInSeconds = 900, Order = 2, IsPublished = true, CreatedAt = DateTime.UtcNow.AddDays(-9) },
                    },
                    ResourceLinks = new List<ResourceLink>
                    {
                        new() { Title = "EVM Cost Tracking Matrix.xlsx", Url = "https://vdcbd.com/resources/evm-tracking.xlsx", Type = "Other", CreatedAt = DateTime.UtcNow.AddDays(-9) },
                    }
                };

                context.CourseModules.AddRange(p1, p2, p3);
                await context.SaveChangesAsync();
            }

            // Seed curriculum for Revit Architecture complete course if missing
            if (courses.TryGetValue("Revit Architecture complete course", out var revit) && !await context.CourseModules.AnyAsync(m => m.CourseId == revit.Id))
            {
                var r1 = new CourseModule
                {
                    CourseId = revit.Id,
                    Title = "Module 01 — BIM Concepts & Revit UI",
                    Description = "Understanding Building Information Modeling, project setup, levels and grids.",
                    Order = 1,
                    IsPublished = true,
                    CreatedAt = DateTime.UtcNow.AddDays(-10),
                    VideoLessons = new List<VideoLesson>
                    {
                        new() { Title = "Introduction to BIM & Revit Workflow", VideoUrl = availableVideoUrl, VideoPublicId = availableVideoPublicId, DurationInSeconds = 850, Order = 1, IsPublished = true, CreatedAt = DateTime.UtcNow.AddDays(-10) },
                        new() { Title = "Setting Up Project Levels and Column Grids", VideoUrl = availableVideoUrl, VideoPublicId = availableVideoPublicId, DurationInSeconds = 950, Order = 2, IsPublished = true, CreatedAt = DateTime.UtcNow.AddDays(-10) },
                    },
                    ResourceLinks = new List<ResourceLink>
                    {
                        new() { Title = "Revit BIM Standards Guide.pdf", Url = "https://vdcbd.com/resources/revit-standards.pdf", Type = "PDF", CreatedAt = DateTime.UtcNow.AddDays(-10) },
                    }
                };

                var r2 = new CourseModule
                {
                    CourseId = revit.Id,
                    Title = "Module 02 — 3D Building Elements",
                    Description = "Modeling walls, doors, windows, curtain walls, floors, and roofs.",
                    Order = 2,
                    IsPublished = true,
                    CreatedAt = DateTime.UtcNow.AddDays(-9),
                    VideoLessons = new List<VideoLesson>
                    {
                        new() { Title = "Compound Wall Modeling & Materials", VideoUrl = availableVideoUrl, VideoPublicId = availableVideoPublicId, DurationInSeconds = 1150, Order = 1, IsPublished = true, CreatedAt = DateTime.UtcNow.AddDays(-9) },
                        new() { Title = "Doors, Windows & Curtain Wall Systems", VideoUrl = availableVideoUrl, VideoPublicId = availableVideoPublicId, DurationInSeconds = 1000, Order = 2, IsPublished = true, CreatedAt = DateTime.UtcNow.AddDays(-9) },
                    },
                    ResourceLinks = new List<ResourceLink>
                    {
                        new() { Title = "Revit Families Pack.zip", Url = "https://vdcbd.com/resources/revit-families.zip", Type = "ZIP", CreatedAt = DateTime.UtcNow.AddDays(-9) },
                    }
                };

                context.CourseModules.AddRange(r1, r2);
                await context.SaveChangesAsync();
            }

            // Seed curriculum for Structural Design Basics if missing
            if (courses.TryGetValue("Structural Design Basics", out var structCourse))
            {
                var structModuleCount = await context.CourseModules.CountAsync(m => m.CourseId == structCourse.Id);
                if (structModuleCount == 0)
                {
                    var s1 = new CourseModule
                    {
                        CourseId = structCourse.Id,
                        Title = "Module 01 — Structural Analysis & Load Cases",
                        Description = "Dead loads, live loads, BNBC compliance, and structural load path tracing.",
                        Order = 1,
                        IsPublished = true,
                        CreatedAt = DateTime.UtcNow.AddDays(-8),
                        VideoLessons = new List<VideoLesson>
                        {
                            new() { Title = "Gravity & Lateral Loads according to BNBC", VideoUrl = availableVideoUrl, VideoPublicId = availableVideoPublicId, DurationInSeconds = 920, Order = 1, IsPublished = true, CreatedAt = DateTime.UtcNow.AddDays(-8) },
                            new() { Title = "Slab, Beam and Column Load Combinations", VideoUrl = availableVideoUrl, VideoPublicId = availableVideoPublicId, DurationInSeconds = 1080, Order = 2, IsPublished = true, CreatedAt = DateTime.UtcNow.AddDays(-8) },
                        },
                        ResourceLinks = new List<ResourceLink>
                        {
                            new() { Title = "BNBC Structural Code Cheatsheet.pdf", Url = "https://vdcbd.com/resources/bnbc-code.pdf", Type = "PDF", CreatedAt = DateTime.UtcNow.AddDays(-8) },
                        }
                    };

                    var s2 = new CourseModule
                    {
                        CourseId = structCourse.Id,
                        Title = "Module 02 — Reinforced Concrete Frame Design",
                        Description = "Flexural & shear detailing for beams and columns according to ACI 318 and BNBC.",
                        Order = 2,
                        IsPublished = true,
                        CreatedAt = DateTime.UtcNow.AddDays(-7),
                        VideoLessons = new List<VideoLesson>
                        {
                            new() { Title = "Flexural & Shear Detailing for RC Beams", VideoUrl = availableVideoUrl, VideoPublicId = availableVideoPublicId, DurationInSeconds = 960, Order = 1, IsPublished = true, CreatedAt = DateTime.UtcNow.AddDays(-7) },
                            new() { Title = "Slenderness & Column Reinforcement Detailing", VideoUrl = availableVideoUrl, VideoPublicId = availableVideoPublicId, DurationInSeconds = 1050, Order = 2, IsPublished = true, CreatedAt = DateTime.UtcNow.AddDays(-7) },
                        },
                        ResourceLinks = new List<ResourceLink>
                        {
                            new() { Title = "Beam Column Design Calculation.xlsx", Url = "https://vdcbd.com/resources/beam-column.xlsx", Type = "Other", CreatedAt = DateTime.UtcNow.AddDays(-7) },
                        }
                    };

                    context.CourseModules.AddRange(s1, s2);
                    await context.SaveChangesAsync();
                }
                else if (structModuleCount == 1)
                {
                    // Add second module if only 1 exists
                    var s2 = new CourseModule
                    {
                        CourseId = structCourse.Id,
                        Title = "Module 02 — Reinforced Concrete Frame Design",
                        Description = "Flexural & shear detailing for beams and columns according to ACI 318 and BNBC.",
                        Order = 2,
                        IsPublished = true,
                        CreatedAt = DateTime.UtcNow.AddDays(-7),
                        VideoLessons = new List<VideoLesson>
                        {
                            new() { Title = "Flexural & Shear Detailing for RC Beams", VideoUrl = availableVideoUrl, VideoPublicId = availableVideoPublicId, DurationInSeconds = 960, Order = 1, IsPublished = true, CreatedAt = DateTime.UtcNow.AddDays(-7) },
                            new() { Title = "Slenderness & Column Reinforcement Detailing", VideoUrl = availableVideoUrl, VideoPublicId = availableVideoPublicId, DurationInSeconds = 1050, Order = 2, IsPublished = true, CreatedAt = DateTime.UtcNow.AddDays(-7) },
                        },
                        ResourceLinks = new List<ResourceLink>
                        {
                            new() { Title = "Beam Column Design Calculation.xlsx", Url = "https://vdcbd.com/resources/beam-column.xlsx", Type = "Other", CreatedAt = DateTime.UtcNow.AddDays(-7) },
                        }
                    };

                    context.CourseModules.Add(s2);
                    await context.SaveChangesAsync();
                }
            }

            // Seed curriculum for BIM for Infrastructure if missing
            if (courses.TryGetValue("BIM for Infrastructure", out var bimInfra) && !await context.CourseModules.AnyAsync(m => m.CourseId == bimInfra.Id))
            {
                var b1 = new CourseModule
                {
                    CourseId = bimInfra.Id,
                    Title = "Module 01 — Civil Infrastructure BIM & Terrain Modeling",
                    Description = "Digital terrain models, topographic survey ingestion, and alignment design.",
                    Order = 1,
                    IsPublished = true,
                    CreatedAt = DateTime.UtcNow.AddDays(-7),
                    VideoLessons = new List<VideoLesson>
                    {
                        new() { Title = "Digital Terrain Modeling & Survey Surfaces", VideoUrl = availableVideoUrl, VideoPublicId = availableVideoPublicId, DurationInSeconds = 840, Order = 1, IsPublished = true, CreatedAt = DateTime.UtcNow.AddDays(-7) },
                        new() { Title = "Road Horizontal & Vertical Alignments", VideoUrl = availableVideoUrl, VideoPublicId = availableVideoPublicId, DurationInSeconds = 960, Order = 2, IsPublished = true, CreatedAt = DateTime.UtcNow.AddDays(-7) },
                    },
                    ResourceLinks = new List<ResourceLink>
                    {
                        new() { Title = "Civil 3D Terrain Guide.pdf", Url = "https://vdcbd.com/resources/civil3d-terrain.pdf", Type = "PDF", CreatedAt = DateTime.UtcNow.AddDays(-7) },
                    }
                };

                var b2 = new CourseModule
                {
                    CourseId = bimInfra.Id,
                    Title = "Module 02 — Corridor Modeling & Earthwork Calculations",
                    Description = "Parametric road assemblies, cross sections, cut/fill calculation, and clash detection.",
                    Order = 2,
                    IsPublished = true,
                    CreatedAt = DateTime.UtcNow.AddDays(-6),
                    VideoLessons = new List<VideoLesson>
                    {
                        new() { Title = "Parametric Subassemblies & Superelevation", VideoUrl = availableVideoUrl, VideoPublicId = availableVideoPublicId, DurationInSeconds = 1020, Order = 1, IsPublished = true, CreatedAt = DateTime.UtcNow.AddDays(-6) },
                        new() { Title = "Cut/Fill Volume Reports & Cross Sections", VideoUrl = availableVideoUrl, VideoPublicId = availableVideoPublicId, DurationInSeconds = 900, Order = 2, IsPublished = true, CreatedAt = DateTime.UtcNow.AddDays(-6) },
                    },
                    ResourceLinks = new List<ResourceLink>
                    {
                        new() { Title = "Road Corridor Assemblies.zip", Url = "https://vdcbd.com/resources/corridor-pack.zip", Type = "ZIP", CreatedAt = DateTime.UtcNow.AddDays(-6) },
                    }
                };

                context.CourseModules.AddRange(b1, b2);
                await context.SaveChangesAsync();
            }

            // Fallback for ANY remaining course in the DB that has 0 modules
            var coursesWithoutModules = await context.Courses
                .Where(c => !context.CourseModules.Any(m => m.CourseId == c.Id))
                .ToListAsync();

            foreach (var courseWithoutMod in coursesWithoutModules)
            {
                var fallbackM1 = new CourseModule
                {
                    CourseId = courseWithoutMod.Id,
                    Title = "Module 01 — Foundations & Core Principles",
                    Description = $"Essential concepts, core methodologies, and practical setup for {courseWithoutMod.Title}.",
                    Order = 1,
                    IsPublished = true,
                    CreatedAt = DateTime.UtcNow.AddDays(-10),
                    VideoLessons = new List<VideoLesson>
                    {
                        new() { Title = "Overview & Core Industry Principles", VideoUrl = availableVideoUrl, VideoPublicId = availableVideoPublicId, DurationInSeconds = 850, Order = 1, IsPublished = true, CreatedAt = DateTime.UtcNow.AddDays(-10) },
                        new() { Title = "Essential Setup & Workflow Standards", VideoUrl = availableVideoUrl, VideoPublicId = availableVideoPublicId, DurationInSeconds = 950, Order = 2, IsPublished = true, CreatedAt = DateTime.UtcNow.AddDays(-10) }
                    },
                    ResourceLinks = new List<ResourceLink>
                    {
                        new() { Title = "Course Reference Guide.pdf", Url = "https://vdcbd.com/resources/reference-guide.pdf", Type = "PDF", CreatedAt = DateTime.UtcNow.AddDays(-10) }
                    }
                };

                var fallbackM2 = new CourseModule
                {
                    CourseId = courseWithoutMod.Id,
                    Title = "Module 02 — Practical Application & Project Delivery",
                    Description = $"Hands-on project workflow, professional execution, and delivery guidelines for {courseWithoutMod.Title}.",
                    Order = 2,
                    IsPublished = true,
                    CreatedAt = DateTime.UtcNow.AddDays(-8),
                    VideoLessons = new List<VideoLesson>
                    {
                        new() { Title = "Hands-on Project Execution", VideoUrl = availableVideoUrl, VideoPublicId = availableVideoPublicId, DurationInSeconds = 1050, Order = 1, IsPublished = true, CreatedAt = DateTime.UtcNow.AddDays(-8) },
                        new() { Title = "Quality Review & Final Deliverables", VideoUrl = availableVideoUrl, VideoPublicId = availableVideoPublicId, DurationInSeconds = 920, Order = 2, IsPublished = true, CreatedAt = DateTime.UtcNow.AddDays(-8) }
                    },
                    ResourceLinks = new List<ResourceLink>
                    {
                        new() { Title = "Project Exercise Files.zip", Url = "https://vdcbd.com/resources/exercise-files.zip", Type = "ZIP", CreatedAt = DateTime.UtcNow.AddDays(-8) }
                    }
                };

                context.CourseModules.AddRange(fallbackM1, fallbackM2);
            }
            if (coursesWithoutModules.Count > 0)
            {
                await context.SaveChangesAsync();
            }

            logger.LogInformation("Seeded complete authentic curriculum for all courses with verified Cloudinary video asset.");

            // 4. Seed Enrollments matching reference timestamps
            if (!await context.Enrollments.AnyAsync())
            {
                var enrList = new List<Enrollment>
                {
                    new() { UserId = studentUsers["shahriar@vdcbd.com"].Id, CourseId = courses["AutoCAD for Civil Engineers"].Id, EnrolledAt = now.AddHours(-2), IsActive = true },
                    new() { UserId = studentUsers["farzana@vdcbd.com"].Id, CourseId = courses["Interior Design Fundamentals"].Id, EnrolledAt = now.AddHours(-5), IsActive = true },
                    new() { UserId = studentUsers["mehedi@vdcbd.com"].Id, CourseId = courses["Project Management in Construction"].Id, EnrolledAt = now.AddDays(-1), IsActive = true },
                    new() { UserId = studentUsers["tanzila@vdcbd.com"].Id, CourseId = courses["Revit Architecture complete course"].Id, EnrolledAt = now.AddDays(-1), IsActive = true },
                    new() { UserId = studentUsers["asif@vdcbd.com"].Id, CourseId = courses["Structural Design Basics"].Id, EnrolledAt = now.AddDays(-2), IsActive = true },
                };
                await context.Enrollments.AddRangeAsync(enrList);
            }

            // 5. Clean up any historical duplicate payment records for the same student & course
            var legacyDuplicates = await context.Payments
                .Where(p => p.TransactionId != null && p.TransactionId.StartsWith("TXN_"))
                .ToListAsync();
            if (legacyDuplicates.Count > 0)
            {
                context.Payments.RemoveRange(legacyDuplicates);
                await context.SaveChangesAsync();
                logger.LogInformation("Removed {Count} legacy duplicate payments.", legacyDuplicates.Count);
            }

            var allPayments = await context.Payments.ToListAsync();
            var duplicateGroups = allPayments
                .GroupBy(p => new { p.UserId, p.CourseId })
                .Where(g => g.Count() > 1)
                .ToList();

            foreach (var grp in duplicateGroups)
            {
                var extras = grp.OrderByDescending(p => p.CreatedAt).Skip(1).ToList();
                context.Payments.RemoveRange(extras);
            }
            if (duplicateGroups.Count > 0)
            {
                await context.SaveChangesAsync();
                logger.LogInformation("Deduplicated payment records so each student has at most one payment per course.");
            }

            // Seed reference realistic non-duplicate payments if needed
            var currentPaymentCount = await context.Payments.CountAsync();
            if (currentPaymentCount < 10)
            {
                var payDefs = new List<(string email, string courseTitle, decimal amount, string status, string method, string txnId, int hoursAgo, string phone)>
                {
                    ("shahriar@vdcbd.com", "AutoCAD for Civil Engineers", 3500m, "Pending", "bKash", "TXN-20250413-001234", -2, "+8801712345678"),
                    ("farzana@vdcbd.com", "Interior Design Fundamentals", 2800m, "Success", "SSLCommerz", "TXN-20250412-001234", -5, "+8801812345679"),
                    ("mehedi@vdcbd.com", "Project Management in Construction", 4200m, "Pending", "bKash", "TXN-20250411-001234", -26, "+8801912345680"),
                    ("tanzila@vdcbd.com", "Revit Architecture complete course", 3000m, "Success", "SSLCommerz", "TXN-20250410-001234", -30, "+8801612345681"),
                    ("asif@vdcbd.com", "Structural Design Basics", 2500m, "Failed", "bKash", "TXN-20250409-001234", -50, "+8801712345682"),
                    ("nusrat@vdcbd.com", "AutoCAD for Civil Engineers", 3200m, "Success", "SSLCommerz", "TXN-20250408-001234", -74, "+8801812345683"),
                    ("shakil@vdcbd.com", "Project Management in Construction", 2000m, "Pending", "bKash", "TXN-20250407-001234", -98, "+8801912345684"),
                    ("fariha@vdcbd.com", "Structural Design Basics", 3500m, "Refunded", "SSLCommerz", "TXN-20250406-001234", -122, "+8801612345685"),
                    ("raihan@vdcbd.com", "Revit Architecture complete course", 3000m, "Success", "bKash", "TXN-20250405-001234", -146, "+8801712345686"),
                    ("hasan@vdcbd.com", "Interior Design Fundamentals", 2800m, "Pending", "Nagad", "TXN-20250404-001234", -170, "+8801812345687"),
                    ("arif@vdcbd.com", "AutoCAD for Civil Engineers", 3500m, "Success", "Bank Transfer", "TXN-20250403-001234", -194, "+8801912345688"),
                    ("tasnim@vdcbd.com", "Structural Design Basics", 2500m, "Refunded", "SSLCommerz", "TXN-20250402-001234", -218, "+8801612345689"),
                };

                var newPayments = new List<PaymentRecord>();
                foreach (var def in payDefs)
                {
                    if (studentUsers.TryGetValue(def.email, out var user) && courses.TryGetValue(def.courseTitle, out var course))
                    {
                        var exists = await context.Payments.AnyAsync(p => (p.UserId == user.Id && p.CourseId == course.Id) || p.TransactionId == def.txnId);
                        if (!exists)
                        {
                            newPayments.Add(new PaymentRecord
                            {
                                UserId = user.Id,
                                CourseId = course.Id,
                                Amount = def.amount,
                                Currency = "BDT",
                                Status = def.status,
                                PaymentMethod = def.method,
                                TransactionId = def.txnId,
                                PhoneNumber = def.phone,
                                CreatedAt = DateTime.SpecifyKind(now.AddHours(def.hoursAgo), DateTimeKind.Utc)
                            });

                            // If Success/Approved, ensure Enrollment exists
                            if (def.status == "Success" || def.status == "Verified" || def.status == "Approved")
                            {
                                var enrExists = await context.Enrollments.AnyAsync(e => e.UserId == user.Id && e.CourseId == course.Id);
                                if (!enrExists)
                                {
                                    context.Enrollments.Add(new Enrollment
                                    {
                                        UserId = user.Id,
                                        CourseId = course.Id,
                                        EnrolledAt = DateTime.SpecifyKind(now.AddHours(def.hoursAgo), DateTimeKind.Utc),
                                        IsActive = true
                                    });
                                }
                            }
                        }
                    }
                }

                if (newPayments.Any())
                {
                    await context.Payments.AddRangeAsync(newPayments);
                    await context.SaveChangesAsync();
                }

                var shahriarRef = await userManager.FindByEmailAsync("shahriar@gmail.com");
                if (shahriarRef != null)
                {
                    var targetCourseTitles = new[] { "AutoCAD for Civil Engineers", "Interior Design Fundamentals", "Structural Design Basics" };
                    foreach (var title in targetCourseTitles)
                    {
                        var c = await context.Courses.FirstOrDefaultAsync(x => x.Title == title);
                        if (c != null && !await context.Enrollments.AnyAsync(e => e.UserId == shahriarRef.Id && e.CourseId == c.Id))
                        {
                            context.Enrollments.Add(new Enrollment
                            {
                                UserId = shahriarRef.Id,
                                CourseId = c.Id,
                                EnrolledAt = DateTime.UtcNow.AddDays(-15),
                                IsActive = true
                            });
                        }
                    }
                    await context.SaveChangesAsync();
                }
            }

            // 6. Seed Manage Seminars reference dataset (24 total: 8 upcoming, 14 completed, 2 cancelled)
            if (await context.Seminars.CountAsync() < 24)
            {
                var existingSeminars = await context.Seminars.ToListAsync();
                if (existingSeminars.Any())
                {
                    context.Seminars.RemoveRange(existingSeminars);
                    await context.SaveChangesAsync();
                }

                var defaultSpeakers = "[{\"name\":\"Engr. Rahat Islam\",\"role\":\"BIM Specialist\",\"company\":\"VDCBD\",\"avatarUrl\":\"https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=200&auto=format&fit=crop&q=80\",\"linkedinUrl\":\"https://linkedin.com\"},{\"name\":\"Arifa Khan\",\"role\":\"Project Manager\",\"company\":\"VDCBD\",\"avatarUrl\":\"https://images.unsplash.com/photo-1580489944761-15a19d654956?w=200&auto=format&fit=crop&q=80\",\"linkedinUrl\":\"https://linkedin.com\"}]";

                var seminars = new List<Seminar>
                {
                    // 1. Modern Construction Techniques (Upcoming)
                    new()
                    {
                        Title = "Modern Construction Techniques",
                        Description = "Industry experts sharing latest methods",
                        FullDescription = "Join industry experts as they share the latest construction techniques, modern tools, and real-world case studies to improve project efficiency and quality.",
                        DateText = "Apr 24, 2025",
                        TimeText = "10:00 AM - 12:00 PM (BDT)",
                        ScheduledAt = DateTime.SpecifyKind(new DateTime(2025, 4, 24, 10, 0, 0), DateTimeKind.Utc),
                        EndAt = DateTime.SpecifyKind(new DateTime(2025, 4, 24, 12, 0, 0), DateTimeKind.Utc),
                        Location = "Online (Zoom)",
                        JoinUrl = "https://zoom.us/j/9876543210",
                        SeminarType = "Online",
                        Status = "Upcoming",
                        Capacity = 100,
                        RegisteredCount = 42,
                        ImageUrl = "https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?w=800&auto=format&fit=crop&q=80",
                        SpeakersJson = defaultSpeakers,
                        IsFree = true,
                        FormUrl = "https://vdcbd.com/seminars/modern-construction",
                        StatusText = "Upcoming",
                        IsActive = true,
                        DisplayOrder = 1,
                        CreatedAt = now.AddDays(-10)
                    },
                    // 2. Sustainable Building Design (Upcoming)
                    new()
                    {
                        Title = "Sustainable Building Design",
                        Description = "Green solutions for a better future",
                        FullDescription = "Explore energy-efficient architecture, LEED certification guidelines, and sustainable materials transforming commercial and residential construction.",
                        DateText = "Apr 28, 2025",
                        TimeText = "02:00 PM - 04:00 PM (BDT)",
                        ScheduledAt = DateTime.SpecifyKind(new DateTime(2025, 4, 28, 14, 0, 0), DateTimeKind.Utc),
                        EndAt = DateTime.SpecifyKind(new DateTime(2025, 4, 28, 16, 0, 0), DateTimeKind.Utc),
                        Location = "VDCBD Office",
                        SeminarType = "Hybrid",
                        Status = "Upcoming",
                        Capacity = 80,
                        RegisteredCount = 28,
                        ImageUrl = "https://images.unsplash.com/photo-1512917774080-9991f1c4c750?w=800&auto=format&fit=crop&q=80",
                        SpeakersJson = "[{\"name\":\"Tanvir Ahmed\",\"role\":\"LEED Accredited Architect\",\"company\":\"VDCBD\",\"avatarUrl\":\"https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=200&auto=format&fit=crop&q=80\",\"linkedinUrl\":\"https://linkedin.com\"}]",
                        IsFree = true,
                        FormUrl = "https://vdcbd.com/seminars/sustainable-design",
                        StatusText = "Upcoming",
                        IsActive = true,
                        DisplayOrder = 2,
                        CreatedAt = now.AddDays(-8)
                    },
                    // 3. BIM for Infrastructure (Upcoming)
                    new()
                    {
                        Title = "BIM for Infrastructure",
                        Description = "Practical application and case studies",
                        FullDescription = "Hands-on masterclass focusing on Civil 3D and Revit workflows for bridges, flyovers, and large-scale highway infrastructure projects.",
                        DateText = "May 05, 2025",
                        TimeText = "11:00 AM - 01:00 PM (BDT)",
                        ScheduledAt = DateTime.SpecifyKind(new DateTime(2025, 5, 5, 11, 0, 0), DateTimeKind.Utc),
                        EndAt = DateTime.SpecifyKind(new DateTime(2025, 5, 5, 13, 0, 0), DateTimeKind.Utc),
                        Location = "Online (Zoom)",
                        JoinUrl = "https://zoom.us/j/9876543211",
                        SeminarType = "Online",
                        Status = "Upcoming",
                        Capacity = 120,
                        RegisteredCount = 65,
                        ImageUrl = "https://images.unsplash.com/photo-1503387762-592deb58ef4e?w=800&auto=format&fit=crop&q=80",
                        SpeakersJson = "[{\"name\":\"Engr. Mahmudul Hasan\",\"role\":\"Infrastructure Lead\",\"company\":\"BUET Alumni\",\"avatarUrl\":\"https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=200&auto=format&fit=crop&q=80\",\"linkedinUrl\":\"https://linkedin.com\"}]",
                        IsFree = true,
                        FormUrl = "https://vdcbd.com/seminars/bim-infrastructure",
                        StatusText = "Upcoming",
                        IsActive = true,
                        DisplayOrder = 3,
                        CreatedAt = now.AddDays(-6)
                    },
                    // 4. Career Opportunities in Civil Eng. (Completed)
                    new()
                    {
                        Title = "Career Opportunities in Civil Eng.",
                        Description = "Insights from industry professionals",
                        FullDescription = "Career roadmap seminar covering domestic and international job markets, licensing requirements, and skill prerequisites for structural and project engineers.",
                        DateText = "Mar 15, 2025",
                        TimeText = "03:00 PM - 05:00 PM (BDT)",
                        ScheduledAt = DateTime.SpecifyKind(new DateTime(2025, 3, 15, 15, 0, 0), DateTimeKind.Utc),
                        EndAt = DateTime.SpecifyKind(new DateTime(2025, 3, 15, 17, 0, 0), DateTimeKind.Utc),
                        Location = "BUET Auditorium",
                        SeminarType = "In-Person",
                        Status = "Completed",
                        Capacity = 150,
                        RegisteredCount = 120,
                        ImageUrl = "https://images.unsplash.com/photo-1522071820081-009f0129c71c?w=800&auto=format&fit=crop&q=80",
                        SpeakersJson = "[{\"name\":\"Prof. Dr. Shamsul Haque\",\"role\":\"Senior Consultant\",\"company\":\"BUET\",\"avatarUrl\":\"https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=200&auto=format&fit=crop&q=80\",\"linkedinUrl\":\"https://linkedin.com\"}]",
                        IsFree = true,
                        FormUrl = "https://vdcbd.com/seminars/career-opportunities",
                        StatusText = "Completed",
                        IsActive = true,
                        DisplayOrder = 4,
                        CreatedAt = now.AddDays(-45)
                    },
                    // 5. Interior Design with BIM (Completed)
                    new()
                    {
                        Title = "Interior Design with BIM",
                        Description = "Design workflows and visualization",
                        FullDescription = "Step-by-step interior modeling and rendering techniques in Revit and Enscape, optimizing residential layout space planning.",
                        DateText = "Feb 20, 2025",
                        TimeText = "10:00 AM - 12:00 PM (BDT)",
                        ScheduledAt = DateTime.SpecifyKind(new DateTime(2025, 2, 20, 10, 0, 0), DateTimeKind.Utc),
                        EndAt = DateTime.SpecifyKind(new DateTime(2025, 2, 20, 12, 0, 0), DateTimeKind.Utc),
                        Location = "Online (Zoom)",
                        JoinUrl = "https://zoom.us/j/9876543212",
                        SeminarType = "Online",
                        Status = "Completed",
                        Capacity = 100,
                        RegisteredCount = 85,
                        ImageUrl = "https://images.unsplash.com/photo-1618221195710-dd6b41faaea6?w=800&auto=format&fit=crop&q=80",
                        SpeakersJson = "[{\"name\":\"Nusrat Jahan\",\"role\":\"Lead Interior Architect\",\"company\":\"VDCBD Studio\",\"avatarUrl\":\"https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=200&auto=format&fit=crop&q=80\",\"linkedinUrl\":\"https://linkedin.com\"}]",
                        IsFree = true,
                        FormUrl = "https://vdcbd.com/seminars/interior-bim",
                        StatusText = "Completed",
                        IsActive = true,
                        DisplayOrder = 5,
                        CreatedAt = now.AddDays(-70)
                    },
                    // 6. Construction Cost Estimation (Completed)
                    new()
                    {
                        Title = "Construction Cost Estimation",
                        Description = "Learn practical estimation techniques",
                        FullDescription = "Comprehensive rate analysis, material quantity takeoff, and tender preparation using current PWD and LGED schedule rates.",
                        DateText = "Jan 18, 2025",
                        TimeText = "02:00 PM - 04:00 PM (BDT)",
                        ScheduledAt = DateTime.SpecifyKind(new DateTime(2025, 1, 18, 14, 0, 0), DateTimeKind.Utc),
                        EndAt = DateTime.SpecifyKind(new DateTime(2025, 1, 18, 16, 0, 0), DateTimeKind.Utc),
                        Location = "VDCBD Office",
                        SeminarType = "In-Person",
                        Status = "Completed",
                        Capacity = 80,
                        RegisteredCount = 60,
                        ImageUrl = "https://images.unsplash.com/photo-1581092160607-ee22621dd758?w=800&auto=format&fit=crop&q=80",
                        SpeakersJson = "[{\"name\":\"Engr. Kamal Hossain\",\"role\":\"Cost Estimator & QS\",\"company\":\"VDCBD\",\"avatarUrl\":\"https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?w=200&auto=format&fit=crop&q=80\",\"linkedinUrl\":\"https://linkedin.com\"}]",
                        IsFree = true,
                        FormUrl = "https://vdcbd.com/seminars/cost-estimation",
                        StatusText = "Completed",
                        IsActive = true,
                        DisplayOrder = 6,
                        CreatedAt = now.AddDays(-100)
                    },
                    // 7. Structural Design Basics (Completed)
                    new()
                    {
                        Title = "Structural Design Basics",
                        Description = "Fundamentals and real-world examples",
                        FullDescription = "Load combinations, footing sizing, beam-column design considerations, and BNBC 2020 code review for residential structures.",
                        DateText = "Jan 05, 2025",
                        TimeText = "11:00 AM - 01:00 PM (BDT)",
                        ScheduledAt = DateTime.SpecifyKind(new DateTime(2025, 1, 5, 11, 0, 0), DateTimeKind.Utc),
                        EndAt = DateTime.SpecifyKind(new DateTime(2025, 1, 5, 13, 0, 0), DateTimeKind.Utc),
                        Location = "Online (Zoom)",
                        JoinUrl = "https://zoom.us/j/9876543213",
                        SeminarType = "Online",
                        Status = "Completed",
                        Capacity = 100,
                        RegisteredCount = 48,
                        ImageUrl = "https://images.unsplash.com/photo-1504307651254-35680f356dfd?w=800&auto=format&fit=crop&q=80",
                        SpeakersJson = "[{\"name\":\"Engr. Saiful Islam\",\"role\":\"Principal Structural Engineer\",\"company\":\"VDCBD\",\"avatarUrl\":\"https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=200&auto=format&fit=crop&q=80\",\"linkedinUrl\":\"https://linkedin.com\"}]",
                        IsFree = true,
                        FormUrl = "https://vdcbd.com/seminars/structural-basics",
                        StatusText = "Completed",
                        IsActive = true,
                        DisplayOrder = 7,
                        CreatedAt = now.AddDays(-115)
                    },
                    // 8. Project Management in Construction (Cancelled)
                    new()
                    {
                        Title = "Project Management in Construction",
                        Description = "Plan, execute and deliver successfully",
                        FullDescription = "Critical path method (CPM), project milestone management, subcontractor oversight, and site safety compliance protocols.",
                        DateText = "Dec 12, 2024",
                        TimeText = "03:00 PM - 05:00 PM (BDT)",
                        ScheduledAt = DateTime.SpecifyKind(new DateTime(2024, 12, 12, 15, 0, 0), DateTimeKind.Utc),
                        EndAt = DateTime.SpecifyKind(new DateTime(2024, 12, 12, 17, 0, 0), DateTimeKind.Utc),
                        Location = "VDCBD Office",
                        SeminarType = "Hybrid",
                        Status = "Cancelled",
                        Capacity = 100,
                        RegisteredCount = 75,
                        ImageUrl = "https://images.unsplash.com/photo-1531834685032-c34bf0d84c77?w=800&auto=format&fit=crop&q=80",
                        SpeakersJson = "[{\"name\":\"Engr. Zahid Hasan\",\"role\":\"Operations Director\",\"company\":\"VDCBD\",\"avatarUrl\":\"https://images.unsplash.com/photo-1522075469751-3a6694fb2f61?w=200&auto=format&fit=crop&q=80\",\"linkedinUrl\":\"https://linkedin.com\"}]",
                        IsFree = true,
                        FormUrl = "https://vdcbd.com/seminars/pm-construction",
                        StatusText = "Cancelled",
                        IsActive = true,
                        DisplayOrder = 8,
                        CreatedAt = now.AddDays(-135)
                    },
                    // 9. Advanced ETABS Dynamic Analysis (Upcoming 4)
                    new()
                    {
                        Title = "Advanced ETABS Dynamic Analysis",
                        Description = "Response spectrum and wind load modeling",
                        FullDescription = "Deep dive into ETABS 21 non-linear response spectrum analysis, P-Delta effects, and diaphragm modeling according to BNBC 2020 wind provisions.",
                        DateText = "May 12, 2025",
                        TimeText = "03:00 PM - 05:00 PM (BDT)",
                        ScheduledAt = DateTime.SpecifyKind(new DateTime(2025, 5, 12, 15, 0, 0), DateTimeKind.Utc),
                        EndAt = DateTime.SpecifyKind(new DateTime(2025, 5, 12, 17, 0, 0), DateTimeKind.Utc),
                        Location = "Online (Zoom)",
                        JoinUrl = "https://zoom.us/j/9876543214",
                        SeminarType = "Online",
                        Status = "Upcoming",
                        Capacity = 90,
                        RegisteredCount = 38,
                        ImageUrl = "https://images.unsplash.com/photo-1541888946425-d81bb19240f5?w=800&auto=format&fit=crop&q=80",
                        SpeakersJson = defaultSpeakers,
                        IsFree = true,
                        FormUrl = "https://vdcbd.com/seminars/etabs-dynamic",
                        StatusText = "Upcoming",
                        IsActive = true,
                        DisplayOrder = 9,
                        CreatedAt = now.AddDays(-4)
                    },
                    // 10. Steel Structure Connections Design (Upcoming 5)
                    new()
                    {
                        Title = "Steel Structure Connections Design",
                        Description = "AISC and BNBC bolt-weld calculation",
                        FullDescription = "Step-by-step connection detailing for moments, shears, and bracing baseplates using AISC 360-16 specifications.",
                        DateText = "May 18, 2025",
                        TimeText = "02:00 PM - 04:00 PM (BDT)",
                        ScheduledAt = DateTime.SpecifyKind(new DateTime(2025, 5, 18, 14, 0, 0), DateTimeKind.Utc),
                        EndAt = DateTime.SpecifyKind(new DateTime(2025, 5, 18, 16, 0, 0), DateTimeKind.Utc),
                        Location = "VDCBD Office",
                        SeminarType = "Hybrid",
                        Status = "Upcoming",
                        Capacity = 80,
                        RegisteredCount = 44,
                        ImageUrl = "https://images.unsplash.com/photo-1503387762-592deb58ef4e?w=800&auto=format&fit=crop&q=80",
                        SpeakersJson = defaultSpeakers,
                        IsFree = true,
                        FormUrl = "https://vdcbd.com/seminars/steel-connections",
                        StatusText = "Upcoming",
                        IsActive = true,
                        DisplayOrder = 10,
                        CreatedAt = now.AddDays(-3)
                    },
                    // 11. Bridge Engineering Fundamentals (Upcoming 6)
                    new()
                    {
                        Title = "Bridge Engineering Fundamentals",
                        Description = "Substructure and pier cap analysis",
                        FullDescription = "Comprehensive structural analysis of prestressed girder bridges, abutments, and elastomeric bearings under AASHTO LRFD standards.",
                        DateText = "May 25, 2025",
                        TimeText = "10:00 AM - 12:00 PM (BDT)",
                        ScheduledAt = DateTime.SpecifyKind(new DateTime(2025, 5, 25, 10, 0, 0), DateTimeKind.Utc),
                        EndAt = DateTime.SpecifyKind(new DateTime(2025, 5, 25, 12, 0, 0), DateTimeKind.Utc),
                        Location = "Online (Zoom)",
                        JoinUrl = "https://zoom.us/j/9876543215",
                        SeminarType = "Online",
                        Status = "Upcoming",
                        Capacity = 100,
                        RegisteredCount = 52,
                        ImageUrl = "https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?w=800&auto=format&fit=crop&q=80",
                        SpeakersJson = defaultSpeakers,
                        IsFree = true,
                        FormUrl = "https://vdcbd.com/seminars/bridge-engineering",
                        StatusText = "Upcoming",
                        IsActive = true,
                        DisplayOrder = 11,
                        CreatedAt = now.AddDays(-2)
                    },
                    // 12. Geotechnical Foundation Solutions (Upcoming 7)
                    new()
                    {
                        Title = "Geotechnical Foundation Solutions",
                        Description = "Deep pile capacity and mat foundations",
                        FullDescription = "Soil investigation report interpretation, settlement calculations, and cast-in-situ bored pile capacity assessment.",
                        DateText = "Jun 02, 2025",
                        TimeText = "03:00 PM - 05:00 PM (BDT)",
                        ScheduledAt = DateTime.SpecifyKind(new DateTime(2025, 6, 2, 15, 0, 0), DateTimeKind.Utc),
                        EndAt = DateTime.SpecifyKind(new DateTime(2025, 6, 2, 17, 0, 0), DateTimeKind.Utc),
                        Location = "BUET Auditorium",
                        SeminarType = "In-Person",
                        Status = "Upcoming",
                        Capacity = 120,
                        RegisteredCount = 70,
                        ImageUrl = "https://images.unsplash.com/photo-1581092160607-ee22621dd758?w=800&auto=format&fit=crop&q=80",
                        SpeakersJson = defaultSpeakers,
                        IsFree = true,
                        FormUrl = "https://vdcbd.com/seminars/geotech-foundations",
                        StatusText = "Upcoming",
                        IsActive = true,
                        DisplayOrder = 12,
                        CreatedAt = now.AddDays(-1)
                    },
                    // 13. Smart City Urban Infrastructure (Upcoming 8)
                    new()
                    {
                        Title = "Smart City Urban Infrastructure",
                        Description = "GIS mapping and stormwater management",
                        FullDescription = "Urban drainage master planning using EPA SWMM, hydrological basin delineations, and smart city sensor telemetry integration.",
                        DateText = "Jun 10, 2025",
                        TimeText = "11:00 AM - 01:00 PM (BDT)",
                        ScheduledAt = DateTime.SpecifyKind(new DateTime(2025, 6, 10, 11, 0, 0), DateTimeKind.Utc),
                        EndAt = DateTime.SpecifyKind(new DateTime(2025, 6, 10, 13, 0, 0), DateTimeKind.Utc),
                        Location = "Online (Zoom)",
                        JoinUrl = "https://zoom.us/j/9876543216",
                        SeminarType = "Online",
                        Status = "Upcoming",
                        Capacity = 100,
                        RegisteredCount = 35,
                        ImageUrl = "https://images.unsplash.com/photo-1512917774080-9991f1c4c750?w=800&auto=format&fit=crop&q=80",
                        SpeakersJson = defaultSpeakers,
                        IsFree = true,
                        FormUrl = "https://vdcbd.com/seminars/smart-city",
                        StatusText = "Upcoming",
                        IsActive = true,
                        DisplayOrder = 13,
                        CreatedAt = now
                    },
                    // 14. AutoCAD Civil 3D for Roads (Completed 5)
                    new()
                    {
                        Title = "AutoCAD Civil 3D for Roads",
                        Description = "Geometric alignment and cross sections",
                        FullDescription = "Corridor modeling, superelevation calculations, earthwork mass-haul diagrams, and plan production for RHD highways.",
                        DateText = "Dec 20, 2024",
                        TimeText = "10:00 AM - 12:00 PM (BDT)",
                        ScheduledAt = DateTime.SpecifyKind(new DateTime(2024, 12, 20, 10, 0, 0), DateTimeKind.Utc),
                        EndAt = DateTime.SpecifyKind(new DateTime(2024, 12, 20, 12, 0, 0), DateTimeKind.Utc),
                        Location = "Online (Zoom)",
                        SeminarType = "Online",
                        Status = "Completed",
                        Capacity = 100,
                        RegisteredCount = 92,
                        ImageUrl = "https://images.unsplash.com/photo-1541888946425-d81bb19240f5?w=800&auto=format&fit=crop&q=80",
                        SpeakersJson = defaultSpeakers,
                        IsFree = true,
                        FormUrl = "https://vdcbd.com/seminars/civil3d-roads",
                        StatusText = "Completed",
                        IsActive = true,
                        DisplayOrder = 14,
                        CreatedAt = now.AddDays(-140)
                    },
                    // 15. Revit Architecture Workshop (Completed 6)
                    new()
                    {
                        Title = "Revit Architecture Workshop",
                        Description = "Parametric family modeling and schedules",
                        FullDescription = "Advanced family creation, material takeoffs, curtain system subdivisions, and BIM execution standards for architects.",
                        DateText = "Nov 28, 2024",
                        TimeText = "02:00 PM - 04:00 PM (BDT)",
                        ScheduledAt = DateTime.SpecifyKind(new DateTime(2024, 11, 28, 14, 0, 0), DateTimeKind.Utc),
                        EndAt = DateTime.SpecifyKind(new DateTime(2024, 11, 28, 16, 0, 0), DateTimeKind.Utc),
                        Location = "VDCBD Office",
                        SeminarType = "Hybrid",
                        Status = "Completed",
                        Capacity = 80,
                        RegisteredCount = 72,
                        ImageUrl = "https://images.unsplash.com/photo-1618221195710-dd6b41faaea6?w=800&auto=format&fit=crop&q=80",
                        SpeakersJson = defaultSpeakers,
                        IsFree = true,
                        FormUrl = "https://vdcbd.com/seminars/revit-workshop",
                        StatusText = "Completed",
                        IsActive = true,
                        DisplayOrder = 15,
                        CreatedAt = now.AddDays(-160)
                    },
                    // 16. Seismic Retrofitting of RC Buildings (Completed 7)
                    new()
                    {
                        Title = "Seismic Retrofitting of RC Buildings",
                        Description = "Jacketing and FRP composite solutions",
                        FullDescription = "Post-earthquake structural damage diagnosis, concrete column jacketing, and carbon fiber polymer (CFRP) wrapping techniques.",
                        DateText = "Nov 15, 2024",
                        TimeText = "03:00 PM - 05:00 PM (BDT)",
                        ScheduledAt = DateTime.SpecifyKind(new DateTime(2024, 11, 15, 15, 0, 0), DateTimeKind.Utc),
                        EndAt = DateTime.SpecifyKind(new DateTime(2024, 11, 15, 17, 0, 0), DateTimeKind.Utc),
                        Location = "BUET Auditorium",
                        SeminarType = "In-Person",
                        Status = "Completed",
                        Capacity = 150,
                        RegisteredCount = 130,
                        ImageUrl = "https://images.unsplash.com/photo-1522071820081-009f0129c71c?w=800&auto=format&fit=crop&q=80",
                        SpeakersJson = defaultSpeakers,
                        IsFree = true,
                        FormUrl = "https://vdcbd.com/seminars/seismic-retrofitting",
                        StatusText = "Completed",
                        IsActive = true,
                        DisplayOrder = 16,
                        CreatedAt = now.AddDays(-175)
                    },
                    // 17. Concrete Mix Design Standards (Completed 8)
                    new()
                    {
                        Title = "Concrete Mix Design Standards",
                        Description = "High performance concrete testing",
                        FullDescription = "ACI 211.1 mix proportioning, water-cement ratio optimization, superplasticizer compatibility, and compressive cylinder testing.",
                        DateText = "Oct 22, 2024",
                        TimeText = "11:00 AM - 01:00 PM (BDT)",
                        ScheduledAt = DateTime.SpecifyKind(new DateTime(2024, 10, 22, 11, 0, 0), DateTimeKind.Utc),
                        EndAt = DateTime.SpecifyKind(new DateTime(2024, 10, 22, 13, 0, 0), DateTimeKind.Utc),
                        Location = "Online (Zoom)",
                        SeminarType = "Online",
                        Status = "Completed",
                        Capacity = 100,
                        RegisteredCount = 78,
                        ImageUrl = "https://images.unsplash.com/photo-1504307651254-35680f356dfd?w=800&auto=format&fit=crop&q=80",
                        SpeakersJson = defaultSpeakers,
                        IsFree = true,
                        FormUrl = "https://vdcbd.com/seminars/concrete-standards",
                        StatusText = "Completed",
                        IsActive = true,
                        DisplayOrder = 17,
                        CreatedAt = now.AddDays(-195)
                    },
                    // 18. Site Safety & OSHA Compliance (Completed 9)
                    new()
                    {
                        Title = "Site Safety & OSHA Compliance",
                        Description = "Hazards prevention and safety protocols",
                        FullDescription = "Fall protection standards, scaffolding stability, personal protective equipment (PPE) enforcement, and emergency response.",
                        DateText = "Oct 10, 2024",
                        TimeText = "02:00 PM - 04:00 PM (BDT)",
                        ScheduledAt = DateTime.SpecifyKind(new DateTime(2024, 10, 10, 14, 0, 0), DateTimeKind.Utc),
                        EndAt = DateTime.SpecifyKind(new DateTime(2024, 10, 10, 16, 0, 0), DateTimeKind.Utc),
                        Location = "VDCBD Office",
                        SeminarType = "In-Person",
                        Status = "Completed",
                        Capacity = 80,
                        RegisteredCount = 65,
                        ImageUrl = "https://images.unsplash.com/photo-1581092160607-ee22621dd758?w=800&auto=format&fit=crop&q=80",
                        SpeakersJson = defaultSpeakers,
                        IsFree = true,
                        FormUrl = "https://vdcbd.com/seminars/site-safety",
                        StatusText = "Completed",
                        IsActive = true,
                        DisplayOrder = 18,
                        CreatedAt = now.AddDays(-210)
                    },
                    // 19. MEP Coordination in High-Rise (Completed 10)
                    new()
                    {
                        Title = "MEP Coordination in High-Rise",
                        Description = "Clash detection with Navisworks",
                        FullDescription = "HVAC duct routing, electrical conduit raceways, plumbing risers coordination, and resolving hard/soft clashes in Navisworks Manage.",
                        DateText = "Sep 25, 2024",
                        TimeText = "10:00 AM - 12:00 PM (BDT)",
                        ScheduledAt = DateTime.SpecifyKind(new DateTime(2024, 9, 25, 10, 0, 0), DateTimeKind.Utc),
                        EndAt = DateTime.SpecifyKind(new DateTime(2024, 9, 25, 12, 0, 0), DateTimeKind.Utc),
                        Location = "Online (Zoom)",
                        SeminarType = "Online",
                        Status = "Completed",
                        Capacity = 100,
                        RegisteredCount = 88,
                        ImageUrl = "https://images.unsplash.com/photo-1503387762-592deb58ef4e?w=800&auto=format&fit=crop&q=80",
                        SpeakersJson = defaultSpeakers,
                        IsFree = true,
                        FormUrl = "https://vdcbd.com/seminars/mep-coordination",
                        StatusText = "Completed",
                        IsActive = true,
                        DisplayOrder = 19,
                        CreatedAt = now.AddDays(-225)
                    },
                    // 20. Project Scheduling with Primavera P6 (Completed 11)
                    new()
                    {
                        Title = "Project Scheduling with Primavera P6",
                        Description = "WBS and resource allocation",
                        FullDescription = "Activity sequencing, critical path methodology, earned value management (EVM), and baseline schedule variance tracking.",
                        DateText = "Sep 10, 2024",
                        TimeText = "03:00 PM - 05:00 PM (BDT)",
                        ScheduledAt = DateTime.SpecifyKind(new DateTime(2024, 9, 10, 15, 0, 0), DateTimeKind.Utc),
                        EndAt = DateTime.SpecifyKind(new DateTime(2024, 9, 10, 17, 0, 0), DateTimeKind.Utc),
                        Location = "Online (Zoom)",
                        SeminarType = "Online",
                        Status = "Completed",
                        Capacity = 100,
                        RegisteredCount = 95,
                        ImageUrl = "https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?w=800&auto=format&fit=crop&q=80",
                        SpeakersJson = defaultSpeakers,
                        IsFree = true,
                        FormUrl = "https://vdcbd.com/seminars/primavera-p6",
                        StatusText = "Completed",
                        IsActive = true,
                        DisplayOrder = 20,
                        CreatedAt = now.AddDays(-240)
                    },
                    // 21. Soil Mechanics & Lab Testing (Completed 12)
                    new()
                    {
                        Title = "Soil Mechanics & Lab Testing",
                        Description = "Atterberg limits and triaxial shear",
                        FullDescription = "Laboratory testing protocols for grain size distribution, unconfined compression test, consolidation parameters, and bearing capacity determination.",
                        DateText = "Aug 20, 2024",
                        TimeText = "02:00 PM - 04:00 PM (BDT)",
                        ScheduledAt = DateTime.SpecifyKind(new DateTime(2024, 8, 20, 14, 0, 0), DateTimeKind.Utc),
                        EndAt = DateTime.SpecifyKind(new DateTime(2024, 8, 20, 16, 0, 0), DateTimeKind.Utc),
                        Location = "BUET Auditorium",
                        SeminarType = "In-Person",
                        Status = "Completed",
                        Capacity = 120,
                        RegisteredCount = 115,
                        ImageUrl = "https://images.unsplash.com/photo-1522071820081-009f0129c71c?w=800&auto=format&fit=crop&q=80",
                        SpeakersJson = defaultSpeakers,
                        IsFree = true,
                        FormUrl = "https://vdcbd.com/seminars/soil-mechanics",
                        StatusText = "Completed",
                        IsActive = true,
                        DisplayOrder = 21,
                        CreatedAt = now.AddDays(-260)
                    },
                    // 22. Facade Engineering Systems (Completed 13)
                    new()
                    {
                        Title = "Facade Engineering Systems",
                        Description = "Curtain walls and thermal insulation",
                        FullDescription = "Structural silicone glazing, unitized curtain wall erection, acoustic performance, and wind pressure resistance criteria.",
                        DateText = "Aug 05, 2024",
                        TimeText = "11:00 AM - 01:00 PM (BDT)",
                        ScheduledAt = DateTime.SpecifyKind(new DateTime(2024, 8, 5, 11, 0, 0), DateTimeKind.Utc),
                        EndAt = DateTime.SpecifyKind(new DateTime(2024, 8, 5, 13, 0, 0), DateTimeKind.Utc),
                        Location = "VDCBD Office",
                        SeminarType = "Hybrid",
                        Status = "Completed",
                        Capacity = 80,
                        RegisteredCount = 55,
                        ImageUrl = "https://images.unsplash.com/photo-1512917774080-9991f1c4c750?w=800&auto=format&fit=crop&q=80",
                        SpeakersJson = defaultSpeakers,
                        IsFree = true,
                        FormUrl = "https://vdcbd.com/seminars/facade-systems",
                        StatusText = "Completed",
                        IsActive = true,
                        DisplayOrder = 22,
                        CreatedAt = now.AddDays(-275)
                    },
                    // 23. Drainage Master Plan Modeling (Completed 14)
                    new()
                    {
                        Title = "Drainage Master Plan Modeling",
                        Description = "SWMM hydrology and flood mitigation",
                        FullDescription = "Catchment runoff hydrographs, culvert hydraulics, underground storm network dimensioning, and flood risk mapping.",
                        DateText = "Jul 18, 2024",
                        TimeText = "10:00 AM - 12:00 PM (BDT)",
                        ScheduledAt = DateTime.SpecifyKind(new DateTime(2024, 7, 18, 10, 0, 0), DateTimeKind.Utc),
                        EndAt = DateTime.SpecifyKind(new DateTime(2024, 7, 18, 12, 0, 0), DateTimeKind.Utc),
                        Location = "Online (Zoom)",
                        SeminarType = "Online",
                        Status = "Completed",
                        Capacity = 100,
                        RegisteredCount = 80,
                        ImageUrl = "https://images.unsplash.com/photo-1503387762-592deb58ef4e?w=800&auto=format&fit=crop&q=80",
                        SpeakersJson = defaultSpeakers,
                        IsFree = true,
                        FormUrl = "https://vdcbd.com/seminars/drainage-swmm",
                        StatusText = "Completed",
                        IsActive = true,
                        DisplayOrder = 23,
                        CreatedAt = now.AddDays(-290)
                    },
                    // 24. Prestressed Concrete Girder Design (Cancelled 2)
                    new()
                    {
                        Title = "Prestressed Concrete Girder Design",
                        Description = "Tendon profiling and anchorage zones",
                        FullDescription = "Pre-tensioned and post-tensioned bridge girder stress limits, losses calculation, and bursting zone reinforcement detailing.",
                        DateText = "Nov 02, 2024",
                        TimeText = "11:00 AM - 01:00 PM (BDT)",
                        ScheduledAt = DateTime.SpecifyKind(new DateTime(2024, 11, 2, 11, 0, 0), DateTimeKind.Utc),
                        EndAt = DateTime.SpecifyKind(new DateTime(2024, 11, 2, 13, 0, 0), DateTimeKind.Utc),
                        Location = "Online (Zoom)",
                        SeminarType = "Online",
                        Status = "Cancelled",
                        Capacity = 80,
                        RegisteredCount = 40,
                        ImageUrl = "https://images.unsplash.com/photo-1541888946425-d81bb19240f5?w=800&auto=format&fit=crop&q=80",
                        SpeakersJson = defaultSpeakers,
                        IsFree = true,
                        FormUrl = "https://vdcbd.com/seminars/prestressed-girder",
                        StatusText = "Cancelled",
                        IsActive = true,
                        DisplayOrder = 24,
                        CreatedAt = now.AddDays(-180)
                    }
                };

                await context.Seminars.AddRangeAsync(seminars);
                await context.SaveChangesAsync();
                logger.LogInformation("Seeded 24 reference seminars (8 upcoming, 14 completed, 2 cancelled).");
            }

            // 7. Seed representative Blog Posts if empty
            if (!await context.BlogPosts.AnyAsync())
            {
                var blogs = new List<BlogPost>
                {
                    new() { Title = "BIM Integration in Modern High-Rise Construction", Slug = "bim-integration-high-rise", Summary = "A practical overview of BIM Execution Plans and CDE workflows in Dhaka.", Content = "Detailed guide on BIM execution in Bangladesh.", IsPublished = true, CreatedAt = now.AddDays(-10) },
                    new() { Title = "BNBC 2020 Seismic Code Compliance Demystified", Slug = "bnbc-2020-seismic-code", Summary = "Essential earthquake load considerations for RC frame design.", Content = "Complete structural walkthrough for civil engineers.", IsPublished = true, CreatedAt = now.AddDays(-8) }
                };
                await context.BlogPosts.AddRangeAsync(blogs);
            }

            await context.SaveChangesAsync();
            logger.LogInformation("Dashboard reference seed data applied successfully.");
        }
    }
}
