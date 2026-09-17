using VDCBD.API.Configs;
using VDCBD.API.Models;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;

namespace VDCBD.API.Data
{
    public static class DbSeeder
    {
        public static async Task SeedAsync(IServiceProvider serviceProvider)
        {
            var userManager = serviceProvider.GetRequiredService<UserManager<ApplicationUser>>();
            var roleManager = serviceProvider.GetRequiredService<RoleManager<IdentityRole>>();
            var context = serviceProvider.GetRequiredService<AppDbContext>();



            // Ensure all existing users are set to Active (since the migration default might be false)
            var usersToActivate = await context.Users.Where(u => !u.IsActive).ToListAsync();
            if (usersToActivate.Any())
            {
                foreach (var u in usersToActivate)
                {
                    u.IsActive = true;
                }
                await context.SaveChangesAsync();
            }

            // ── Roles ─────────────────────────────────────────────────────────────
            string[] roles = { "Admin", "Student", "User" };
            foreach (var role in roles)
            {
                if (!await roleManager.RoleExistsAsync(role))
                    await roleManager.CreateAsync(new IdentityRole(role));
            }

            // Ensure ai-chatbot-context CMS ContentBlock exists
            var chatbotBlock = await context.ContentBlocks.FirstOrDefaultAsync(b => b.Identifier == "ai-chatbot-context");
            if (chatbotBlock == null)
            {
                context.ContentBlocks.Add(new ContentBlock
                {
                    Id = Guid.NewGuid(),
                    Identifier = "ai-chatbot-context",
                    Content = "Victory Design & Construction (VDCBD) is a leading architectural design and structural consultancy firm in Bangladesh.\n\nBranches:\n- Main Branch: Eastern Kamalapur Complex, 2nd Floor, Office No 206, Kamalapur, Dhaka 1000.\n- Branch Office: Madhya Bazar, Chandina, Cumilla.\n\nContacts:\n- Phone: +88 01779481486, +88 01868785980\n- Email: victorydesign72@gmail.com\n\nServices Offered:\n1. Architectural Design\n2. Structural Design\n3. Interior Design\n4. Construction Management\n5. Engineering Consultancy\n6. Project Supervision\n7. Estimation & Costing\n8. Renovation & Space Planning\n\nAcademy Courses:\n- Modern Interior Design Mastery (BDT 4,999) - Learn residential and commercial design, AutoCAD, 3ds Max, V-Ray, and site management.\n- Structural Engineering & Revit (BDT 5,999) - Revit workflows, ETABS analysis, and structural detailing.\n- Site Engineering and Supervision (BDT 3,500) - Field supervision, calculations, and safety rules.",
                    Type = "Text",
                    IsActive = true,
                    CreatedAt = DateTime.UtcNow
                });
            }

            // Ensure about-company-vision exists
            var visionBlock = await context.ContentBlocks.FirstOrDefaultAsync(b => b.Identifier == "about-company-vision");
            if (visionBlock == null)
            {
                context.ContentBlocks.Add(new ContentBlock
                {
                    Id = Guid.NewGuid(),
                    Identifier = "about-company-vision",
                    Content = "To be the most trusted structural engineering, architectural planning, and interior designing firm in Bangladesh, delivering sustainable, state-of-the-art designs aligned with global standards.",
                    Type = "Text",
                    IsActive = true,
                    CreatedAt = DateTime.UtcNow
                });
            }

            // Ensure contact-office-address exists
            var contactBlock = await context.ContentBlocks.FirstOrDefaultAsync(b => b.Identifier == "contact-office-address");
            if (contactBlock == null)
            {
                context.ContentBlocks.Add(new ContentBlock
                {
                    Id = Guid.NewGuid(),
                    Identifier = "contact-office-address",
                    Content = "Main Branch: Eastern Kamalapur Complex, 2nd Floor, Office No 206, Kamalapur, Dhaka 1000.\nCumilla Branch: Madhya Bazar, Chandina, Cumilla.",
                    Type = "Text",
                    IsActive = true,
                    CreatedAt = DateTime.UtcNow
                });
            }

            // Ensure academy-training-tagline exists
            var trainingBlock = await context.ContentBlocks.FirstOrDefaultAsync(b => b.Identifier == "academy-training-tagline");
            if (trainingBlock == null)
            {
                context.ContentBlocks.Add(new ContentBlock
                {
                    Id = Guid.NewGuid(),
                    Identifier = "academy-training-tagline",
                    Content = "VDCBD Academy empowers next-generation engineers, architects, and designers with hands-on professional courses in Revit, interior design, and site supervision.",
                    Type = "Text",
                    IsActive = true,
                    CreatedAt = DateTime.UtcNow
                });
            }

            // Ensure home-hero-subtitle exists
            var heroBlock = await context.ContentBlocks.FirstOrDefaultAsync(b => b.Identifier == "home-hero-subtitle");
            if (heroBlock == null)
            {
                context.ContentBlocks.Add(new ContentBlock
                {
                    Id = Guid.NewGuid(),
                    Identifier = "home-hero-subtitle",
                    Content = "Professional structural, architectural, and interior solutions. Over 2,500+ trained professionals and 50+ completed architectural projects in Bangladesh.",
                    Type = "Text",
                    IsActive = true,
                    CreatedAt = DateTime.UtcNow
                });
            }

            await context.SaveChangesAsync();

            // ── Admin User ────────────────────────────────────────────────────────
            const string adminEmail = "admin@vtclbd.com";
            if (await userManager.FindByEmailAsync(adminEmail) == null)
            {
                var admin = new ApplicationUser
                {
                    UserName = adminEmail,
                    Email = adminEmail,
                    FullName = "System Administrator",
                    Role = "Admin",
                    CreatedAt = DateTime.UtcNow
                };
                var r = await userManager.CreateAsync(admin, "Admin@123!");
                if (r.Succeeded) await userManager.AddToRoleAsync(admin, "Admin");
            }

            // ── Demo Student ──────────────────────────────────────────────────────
            const string studentEmail = "student@vtclbd.com";
            ApplicationUser? studentUser = null;
            if (await userManager.FindByEmailAsync(studentEmail) == null)
            {
                studentUser = new ApplicationUser
                {
                    UserName = studentEmail,
                    Email = studentEmail,
                    FullName = "Demo Student",
                    Role = "Student",
                    CreatedAt = DateTime.UtcNow
                };
                var r = await userManager.CreateAsync(studentUser, "Student@123!");
                if (r.Succeeded) await userManager.AddToRoleAsync(studentUser, "Student");
            }
            else
            {
                studentUser = await userManager.FindByEmailAsync(studentEmail);
            }

            // ── Revit Course Seed (If not present) ────────────────────────────────
            const string videoUrl = "https://res.cloudinary.com/dniosv5ot/video/upload/v1779370284/engineers_roeyve.mp4";

            // ── Clean up duplicate courses by Title ────────────────────────────────
            var allDbCourses = await context.Courses.ToListAsync();
            var groupedCourses = allDbCourses.GroupBy(c => c.Title.Trim().ToLower());
            foreach (var group in groupedCourses)
            {
                var duplicates = group.Skip(1).ToList();
                if (duplicates.Any())
                {
                    foreach (var dup in duplicates)
                    {
                        var dupModules = await context.CourseModules.Where(m => m.CourseId == dup.Id).ToListAsync();
                        var dupModuleIds = dupModules.Select(m => m.Id).ToList();
                        var dupLessons = await context.VideoLessons.Where(l => dupModuleIds.Contains(l.ModuleId)).ToListAsync();
                        var dupResources = await context.ResourceLinks.Where(r => dupModuleIds.Contains(r.ModuleId)).ToListAsync();
                        var dupEnrollments = await context.Enrollments.Where(e => e.CourseId == dup.Id).ToListAsync();
                        var dupPayments = await context.Payments.Where(p => p.CourseId == dup.Id).ToListAsync();

                        context.VideoLessons.RemoveRange(dupLessons);
                        context.ResourceLinks.RemoveRange(dupResources);
                        context.Enrollments.RemoveRange(dupEnrollments);
                        context.Payments.RemoveRange(dupPayments);
                        context.CourseModules.RemoveRange(dupModules);
                        context.Courses.Remove(dup);
                    }
                }
            }
            await context.SaveChangesAsync();

            var hasRevit = await context.Courses.AnyAsync(c => c.Title == "Revit for Building Information Modeling");
            if (!hasRevit)
            {
                var revitCourseId = Guid.NewGuid();
                var revitCourse = new Course
                {
                    Id = revitCourseId,
                    Title = "Revit for Building Information Modeling",
                    Description = "Learn Autodesk Revit for Building Information Modeling (BIM). Master 3D architectural modeling, structural elements, family creation, annotations, and coordination workflows to deliver professional-grade BIM projects.",
                    Price = 6500,
                    VideoUrl = videoUrl,
                    InstructorName = "Engr. Maruf Rahman",
                    IsPublished = true,
                    CreatedAt = DateTime.UtcNow
                };
                context.Courses.Add(revitCourse);

                var rm1 = Guid.NewGuid();
                var rm2 = Guid.NewGuid();

                var revitModules = new List<CourseModule>
                {
                    new() { Id = rm1, CourseId = revitCourseId, Title = "Introduction to BIM & Revit Interface", Description = "Understand BIM concepts and navigate the Revit workspace.", Order = 1, IsPublished = true, CreatedAt = DateTime.UtcNow },
                    new() { Id = rm2, CourseId = revitCourseId, Title = "Modeling Architectural Elements", Description = "Learn to create walls, doors, windows, floors, and roofs.", Order = 2, IsPublished = true, CreatedAt = DateTime.UtcNow }
                };
                context.CourseModules.AddRange(revitModules);

                var revitLessons = new List<VideoLesson>
                {
                    new() { Id = Guid.NewGuid(), ModuleId = rm1, Title = "BIM Concepts & Revit Overview", VideoUrl = videoUrl, DurationInSeconds = 520, Order = 1, IsPublished = true, CreatedAt = DateTime.UtcNow },
                    new() { Id = Guid.NewGuid(), ModuleId = rm1, Title = "Revit UI Tour & Navigation", VideoUrl = videoUrl, DurationInSeconds = 640, Order = 2, IsPublished = true, CreatedAt = DateTime.UtcNow },
                    new() { Id = Guid.NewGuid(), ModuleId = rm2, Title = "Creating Walls & Openings", VideoUrl = videoUrl, DurationInSeconds = 800, Order = 1, IsPublished = true, CreatedAt = DateTime.UtcNow },
                    new() { Id = Guid.NewGuid(), ModuleId = rm2, Title = "Placing Doors & Windows", VideoUrl = videoUrl, DurationInSeconds = 710, Order = 2, IsPublished = true, CreatedAt = DateTime.UtcNow }
                };
                context.VideoLessons.AddRange(revitLessons);
                
                await context.SaveChangesAsync();
            }

            // ── Service Offerings (admin-managed) ────────────────────────────────
            if (!await context.Services.AnyAsync())
            {
                context.Services.AddRange(new List<Service>
                {
                    new()
                    {
                        Id           = Guid.NewGuid(),
                        Title        = "Architectural Design & Revit Modeling",
                        Subtitle     = "Intelligent 3D Building Models",
                        Description  = "Modern space planning, 2D/3D visualization, and BNBC-compliant layouts modeled from LOD 100 to 500 in Revit.",
                        Features     = "Space planning|2D floor plans|3D exterior rendering|BNBC zoning guidelines",
                        WorkflowSteps = "Client Brief|Concept Design|3D Visualization|Zoning Approval",
                        IconName     = "architecture",
                        Category     = "Design",
                        LearnMoreUrl = "/services/architectural-design",
                        ImageUrl     = "https://images.unsplash.com/photo-1512917774080-9991f1c4c750?w=1200&auto=format&fit=crop&q=80",
                        IsPublished  = true,
                        DisplayOrder = 1,
                        CreatedAt    = DateTime.UtcNow
                    },
                    new()
                    {
                        Id           = Guid.NewGuid(),
                        Title        = "Structural Engineering & Analysis",
                        Subtitle     = "Precision Structural Modeling",
                        Description  = "Detailed safety analysis, BNBC-compliant structural designs, ETABS modeling, and cost-efficient reinforcement drafting.",
                        Features     = "Seismic resistance|ETABS analysis|Soil analysis matching|Cost-optimized steel",
                        WorkflowSteps = "Soil Report Review|Load Calculation|ETABS Modeling|Reinforcement Drafting",
                        IconName     = "beam",
                        Category     = "Structural",
                        LearnMoreUrl = "/services/structural-engineering",
                        ImageUrl     = "https://images.unsplash.com/photo-1541888946425-d81bb19240f5?w=1200&auto=format&fit=crop&q=80",
                        IsPublished  = true,
                        DisplayOrder = 2,
                        CreatedAt    = DateTime.UtcNow
                    },
                    new()
                    {
                        Id           = Guid.NewGuid(),
                        Title        = "MEP Coordination & Routing",
                        Subtitle     = "Clash-Free MEP Systems",
                        Description  = "Full MEP coordination using Revit, routing mechanical ducts, electrical conduits, and plumbing networks to ensure a clash-free installation.",
                        Features     = "Mechanical duct routing|Electrical conduit modeling|Plumbing layouts|Navisworks clash detection",
                        WorkflowSteps = "Routing & System Planning|Individual System Layouts|Inter-disciplinary Coordination|Clash Resolution & Delivery",
                        IconName     = "settings",
                        Category     = "MEP",
                        LearnMoreUrl = "/services/mep-coordination",
                        ImageUrl     = "https://images.unsplash.com/photo-1621905251189-08b45d6a269e?w=1200&auto=format&fit=crop&q=80",
                        IsPublished  = true,
                        DisplayOrder = 3,
                        CreatedAt    = DateTime.UtcNow
                    },
                    new()
                    {
                        Id           = Guid.NewGuid(),
                        Title        = "BIM Management & Coordination",
                        Subtitle     = "Central Model Administration",
                        Description  = "Professional BIM project management, establishing the BIM Execution Plan (BEP), setting up Common Data Environments (CDE), and workshared models.",
                        Features     = "BIM Execution Plan (BEP)|Common Data Environment setup|Clash management & reviews|ISO 19650 compliance",
                        WorkflowSteps = "BEP Setup & Alignment|CDE & Worksharing Init|Regular Coordination Meetings|As-Built Delivery",
                        IconName     = "network",
                        Category     = "Coordination",
                        LearnMoreUrl = "/services/bim-management",
                        ImageUrl     = "https://images.unsplash.com/photo-1531538606174-0f90ff5dce83?w=1200&auto=format&fit=crop&q=80",
                        IsPublished  = true,
                        DisplayOrder = 4,
                        CreatedAt    = DateTime.UtcNow
                    },
                    new()
                    {
                        Id           = Guid.NewGuid(),
                        Title        = "Interior Design & Space Planning",
                        Subtitle     = "Modern Bespoke Interior Solutions",
                        Description  = "Modern interior styling, custom furniture designs, ceiling decoration, and bespoke residential/commercial space revamping.",
                        Features     = "Bespoke furniture|Lighting plans|Acoustic panels|Modern styling",
                        WorkflowSteps = "Site Measurement|Moodboards|3D Mockups|Material Selection",
                        IconName     = "interior",
                        Category     = "Interior",
                        LearnMoreUrl = "/services/interior-design",
                        ImageUrl     = "https://images.unsplash.com/photo-1618221195710-dd6b41faaea6?w=1200&auto=format&fit=crop&q=80",
                        IsPublished  = true,
                        DisplayOrder = 5,
                        CreatedAt    = DateTime.UtcNow
                    },
                    new()
                    {
                        Id           = Guid.NewGuid(),
                        Title        = "Quantity Takeoff & Cost Estimation",
                        Subtitle     = "Precise Bill of Quantities (BOQ)",
                        Description  = "Advanced material takeoff and construction cost estimation from 2D drawings and 3D BIM models, ensuring accurate budget planning.",
                        Features     = "3D model-based takeoffs|Detailed material breakdown|Cost estimations & budget plans|BOQ preparation",
                        WorkflowSteps = "Drawing & Model Review|Quantity Takeoff Extraction|Rate Analysis & Estimating|BOQ Generation & Reporting",
                        IconName     = "settings",
                        Category     = "Estimation",
                        LearnMoreUrl = "/services/cost-estimation",
                        ImageUrl     = "https://images.unsplash.com/photo-1554224155-8d04cb21cd6c?w=1200&auto=format&fit=crop&q=80",
                        IsPublished  = true,
                        DisplayOrder = 6,
                        CreatedAt    = DateTime.UtcNow
                    },
                    new()
                    {
                        Id           = Guid.NewGuid(),
                        Title        = "Site Supervision & Quality Control",
                        Subtitle     = "Expert Field Inspection",
                        Description  = "On-site engineering supervision, safety auditing, and design compliance checking to ensure construction matches plans.",
                        Features     = "Routine checks|Design compliance check|Contractor work audit|Checklist approvals",
                        WorkflowSteps = "Site Visit Scheduling|Checklist Inspection|Correction Orders|Final Sign-off",
                        IconName     = "construction",
                        Category     = "Supervision",
                        LearnMoreUrl = "/services/site-supervision",
                        ImageUrl     = "https://images.unsplash.com/photo-1504917595217-d4dc5ebe6122?w=1200&auto=format&fit=crop&q=80",
                        IsPublished  = true,
                        DisplayOrder = 7,
                        CreatedAt    = DateTime.UtcNow
                    },
                    new()
                    {
                        Id           = Guid.NewGuid(),
                        Title        = "Structural Steel & Rebar Detailing",
                        Subtitle     = "Pre-Fabrication Shop Drawings",
                        Description  = "Precise reinforcement and structural steel modeling and detailing, delivering exact shop drawings and cutting schedules.",
                        Features     = "Rebar bending schedules|Steel connection details|Pre-fabrication shop drawings|Material lists",
                        WorkflowSteps = "Detailed Specifications Review|3D Detailing Model Creation|Shop Drawing Generation|Fabricator Sign-off & Quality Audit",
                        IconName     = "beam",
                        Category     = "Detailing",
                        LearnMoreUrl = "/services/structural-detailing",
                        ImageUrl     = "https://images.unsplash.com/photo-1486325212027-8081e485255e?w=1200&auto=format&fit=crop&q=80",
                        IsPublished  = true,
                        DisplayOrder = 8,
                        CreatedAt    = DateTime.UtcNow
                    },
                    new()
                    {
                        Id           = Guid.NewGuid(),
                        Title        = "Custom Web & Full-Stack Development",
                        Subtitle     = "MERN Stack & ASP.NET Enterprise Systems",
                        Description  = "High-performance custom web applications built with modern architectures: Next.js/React, Node.js, Express, MongoDB (MERN) and enterprise backends with ASP.NET Core & C#.",
                        Features     = "MERN Stack (React, Node, Express, Mongo)|ASP.NET Core & C# Enterprise APIs|Responsive Next.js & Tailwind/CSS|Cloud Deployment & Docker CI/CD",
                        WorkflowSteps = "Requirement & Wireframing|Architecture & DB Design|Full-Stack Development|Testing & Deployment",
                        IconName     = "code",
                        Category     = "Web & Software",
                        LearnMoreUrl = "/services/custom-web-development",
                        ImageUrl     = "https://images.unsplash.com/photo-1555066931-4365d14bab8c?w=1200&auto=format&fit=crop&q=80",
                        IsPublished  = true,
                        DisplayOrder = 9,
                        CreatedAt    = DateTime.UtcNow
                    },
                    new()
                    {
                        Id           = Guid.NewGuid(),
                        Title        = "CMS Website Design & Development",
                        Subtitle     = "WordPress & Webflow Digital Experiences",
                        Description  = "Bespoke visual experiences built on WordPress and Webflow, engineered for lightning speed, SEO dominance, dynamic content management, and effortless client editing.",
                        Features     = "Custom WordPress Themes & ACF|Interactive Webflow CMS Websites|Technical SEO & Speed Optimization|Client-Friendly Visual Editor",
                        WorkflowSteps = "Figma UI/UX Mockup|CMS Setup & Modeling|Interactive Build|SEO & Launch",
                        IconName     = "cms",
                        Category     = "Web & Software",
                        LearnMoreUrl = "/services/cms-website-design",
                        ImageUrl     = "https://images.unsplash.com/photo-1460925895917-afdab827c52f?w=1200&auto=format&fit=crop&q=80",
                        IsPublished  = true,
                        DisplayOrder = 10,
                        CreatedAt    = DateTime.UtcNow
                    },
                    new()
                    {
                        Id           = Guid.NewGuid(),
                        Title        = "Workflow Automation & Systems Integration",
                        Subtitle     = "n8n Automation & API Integration",
                        Description  = "End-to-end business workflow automation using n8n, connecting CRMs, databases, email services, webhooks, and AI models to eliminate repetitive tasks and streamline operations.",
                        Features     = "Custom n8n Pipeline Workflows|Multi-Service REST API Webhooks|CRM & Payment Gateway Sync|AI Agent & Chatbot Integrations",
                        WorkflowSteps = "Process Audit & Mapping|n8n Workflow Engineering|API & Webhook Testing|Monitoring & Automation Rollout",
                        IconName     = "automation",
                        Category     = "Web & Software",
                        LearnMoreUrl = "/services/workflow-automation",
                        ImageUrl     = "https://images.unsplash.com/photo-1518770660439-4636190af475?w=1200&auto=format&fit=crop&q=80",
                        IsPublished  = true,
                        DisplayOrder = 11,
                        CreatedAt    = DateTime.UtcNow
                    }
                });
                await context.SaveChangesAsync();
            }
            else
            {
                // Ensure Web & Software services exist even if services were previously seeded
                var webServices = new List<Service>
                {
                    new()
                    {
                        Id           = Guid.NewGuid(),
                        Title        = "Custom Web & Full-Stack Development",
                        Subtitle     = "MERN Stack & ASP.NET Enterprise Systems",
                        Description  = "High-performance custom web applications built with modern architectures: Next.js/React, Node.js, Express, MongoDB (MERN) and enterprise backends with ASP.NET Core & C#.",
                        Features     = "MERN Stack (React, Node, Express, Mongo)|ASP.NET Core & C# Enterprise APIs|Responsive Next.js & Tailwind/CSS|Cloud Deployment & Docker CI/CD",
                        WorkflowSteps = "Requirement & Wireframing|Architecture & DB Design|Full-Stack Development|Testing & Deployment",
                        IconName     = "code",
                        Category     = "Web & Software",
                        LearnMoreUrl = "/services/custom-web-development",
                        ImageUrl     = "https://images.unsplash.com/photo-1555066931-4365d14bab8c?w=1200&auto=format&fit=crop&q=80",
                        IsPublished  = true,
                        DisplayOrder = 9,
                        CreatedAt    = DateTime.UtcNow
                    },
                    new()
                    {
                        Id           = Guid.NewGuid(),
                        Title        = "CMS Website Design & Development",
                        Subtitle     = "WordPress & Webflow Digital Experiences",
                        Description  = "Bespoke visual experiences built on WordPress and Webflow, engineered for lightning speed, SEO dominance, dynamic content management, and effortless client editing.",
                        Features     = "Custom WordPress Themes & ACF|Interactive Webflow CMS Websites|Technical SEO & Speed Optimization|Client-Friendly Visual Editor",
                        WorkflowSteps = "Figma UI/UX Mockup|CMS Setup & Modeling|Interactive Build|SEO & Launch",
                        IconName     = "cms",
                        Category     = "Web & Software",
                        LearnMoreUrl = "/services/cms-website-design",
                        ImageUrl     = "https://images.unsplash.com/photo-1460925895917-afdab827c52f?w=1200&auto=format&fit=crop&q=80",
                        IsPublished  = true,
                        DisplayOrder = 10,
                        CreatedAt    = DateTime.UtcNow
                    },
                    new()
                    {
                        Id           = Guid.NewGuid(),
                        Title        = "Workflow Automation & Systems Integration",
                        Subtitle     = "n8n Automation & API Integration",
                        Description  = "End-to-end business workflow automation using n8n, connecting CRMs, databases, email services, webhooks, and AI models to eliminate repetitive tasks and streamline operations.",
                        Features     = "Custom n8n Pipeline Workflows|Multi-Service REST API Webhooks|CRM & Payment Gateway Sync|AI Agent & Chatbot Integrations",
                        WorkflowSteps = "Process Audit & Mapping|n8n Workflow Engineering|API & Webhook Testing|Monitoring & Automation Rollout",
                        IconName     = "automation",
                        Category     = "Web & Software",
                        LearnMoreUrl = "/services/workflow-automation",
                        ImageUrl     = "https://images.unsplash.com/photo-1518770660439-4636190af475?w=1200&auto=format&fit=crop&q=80",
                        IsPublished  = true,
                        DisplayOrder = 11,
                        CreatedAt    = DateTime.UtcNow
                    }
                };

                bool anyAdded = false;
                foreach (var ws in webServices)
                {
                    if (!await context.Services.AnyAsync(s => s.Title == ws.Title))
                    {
                        context.Services.Add(ws);
                        anyAdded = true;
                    }
                }
                if (anyAdded)
                {
                    await context.SaveChangesAsync();
                }
            }

            // ── Clean up/delete Modern Interior Design Mastery if exists ──────────
            var oldDesignCourse = await context.Courses.FirstOrDefaultAsync(c => c.Title == "Modern Interior Design Mastery");
            if (oldDesignCourse != null)
            {
                var oldModules = await context.CourseModules.Where(m => m.CourseId == oldDesignCourse.Id).ToListAsync();
                var oldModuleIds = oldModules.Select(m => m.Id).ToList();
                var oldLessons = await context.VideoLessons.Where(l => oldModuleIds.Contains(l.ModuleId)).ToListAsync();
                var oldResources = await context.ResourceLinks.Where(r => oldModuleIds.Contains(r.ModuleId)).ToListAsync();
                var oldEnrollments = await context.Enrollments.Where(e => e.CourseId == oldDesignCourse.Id).ToListAsync();
                var oldPayments = await context.Payments.Where(p => p.CourseId == oldDesignCourse.Id).ToListAsync();

                context.VideoLessons.RemoveRange(oldLessons);
                context.ResourceLinks.RemoveRange(oldResources);
                context.Enrollments.RemoveRange(oldEnrollments);
                context.Payments.RemoveRange(oldPayments);
                context.CourseModules.RemoveRange(oldModules);
                context.Courses.Remove(oldDesignCourse);
                await context.SaveChangesAsync();
            }

            // ── Skip rest if already seeded ───────────────────────────────────────
            var course2 = await context.Courses.FirstOrDefaultAsync(c => c.Title == "Structural Engineering Fundamentals");
            var course3 = await context.Courses.FirstOrDefaultAsync(c => c.Title == "AutoCAD for Construction Professionals");
            Guid course2Id;
            Guid course3Id;
            Guid l1 = Guid.NewGuid();
            Guid l2 = Guid.NewGuid();

            if (course2 == null || course3 == null)
            {
                // Delete old ones to avoid duplicates if partial seed exists
                if (course2 != null) context.Courses.Remove(course2);
                if (course3 != null) context.Courses.Remove(course3);
                await context.SaveChangesAsync();

                course2Id = Guid.NewGuid();
                course3Id = Guid.NewGuid();

                var courses = new List<Course>
                {
                    new()
                    {
                        Id = course2Id,
                        Title = "Structural Engineering Fundamentals",
                        Description = "Master the core principles of structural engineering — load calculations, material science, beam and column design, and foundation types. Designed for civil engineering students and construction professionals.",
                        Price = 5999,
                        VideoUrl = videoUrl,
                        InstructorName = "Dr. James Patel",
                        IsPublished = true,
                        CreatedAt = DateTime.UtcNow.AddDays(-45)
                    },
                    new()
                    {
                        Id = course3Id,
                        Title = "AutoCAD for Construction Professionals",
                        Description = "From zero to production-ready 2D and 3D drawings. Learn AutoCAD tools, layers, blocks, annotation, and printing workflows tailored for construction and architectural projects.",
                        Price = 3499,
                        VideoUrl = videoUrl,
                        InstructorName = "Mark Johnson",
                        IsPublished = true,
                        CreatedAt = DateTime.UtcNow.AddDays(-30)
                    }
                };
                context.Courses.AddRange(courses);

                var m4 = Guid.NewGuid(); var m5 = Guid.NewGuid();
                var m6 = Guid.NewGuid(); var m7 = Guid.NewGuid();

                var modules = new List<CourseModule>
                {
                    new() { Id = m4, CourseId = course2Id, Title = "Introduction to Structural Systems", Description = "Overview of load paths and structural systems.", Order = 1, IsPublished = true, CreatedAt = DateTime.UtcNow },
                    new() { Id = m5, CourseId = course2Id, Title = "Beam & Column Design", Description = "Calculations and design principles for beams and columns.", Order = 2, IsPublished = true, CreatedAt = DateTime.UtcNow },
                    new() { Id = m6, CourseId = course3Id, Title = "AutoCAD Interface & Setup", Description = "Navigate the AutoCAD workspace and configure it for construction work.", Order = 1, IsPublished = true, CreatedAt = DateTime.UtcNow },
                    new() { Id = m7, CourseId = course3Id, Title = "2D Drafting Essentials", Description = "Lines, circles, arcs, annotations, and dimensions.", Order = 2, IsPublished = true, CreatedAt = DateTime.UtcNow },
                };
                context.CourseModules.AddRange(modules);

                var lessons = new List<VideoLesson>
                {
                    new() { Id = l1, ModuleId = m4, Title = "Load Path Fundamentals", VideoUrl = videoUrl, DurationInSeconds = 780, Order = 1, IsPublished = true, CreatedAt = DateTime.UtcNow },
                    new() { Id = l2, ModuleId = m4, Title = "Types of Structural Systems", VideoUrl = videoUrl, DurationInSeconds = 840, Order = 2, IsPublished = true, CreatedAt = DateTime.UtcNow },
                    new() { Id = Guid.NewGuid(), ModuleId = m5, Title = "Beam Design Calculations", VideoUrl = videoUrl, DurationInSeconds = 960, Order = 1, IsPublished = true, CreatedAt = DateTime.UtcNow },
                    new() { Id = Guid.NewGuid(), ModuleId = m5, Title = "Column Load Analysis", VideoUrl = videoUrl, DurationInSeconds = 720, Order = 2, IsPublished = true, CreatedAt = DateTime.UtcNow },
                    new() { Id = Guid.NewGuid(), ModuleId = m6, Title = "AutoCAD Workspace Tour", VideoUrl = videoUrl, DurationInSeconds = 600, Order = 1, IsPublished = true, CreatedAt = DateTime.UtcNow },
                    new() { Id = Guid.NewGuid(), ModuleId = m6, Title = "Setting Up Drawing Units", VideoUrl = videoUrl, DurationInSeconds = 450, Order = 2, IsPublished = true, CreatedAt = DateTime.UtcNow },
                    new() { Id = Guid.NewGuid(), ModuleId = m7, Title = "Drawing Lines & Polylines", VideoUrl = videoUrl, DurationInSeconds = 660, Order = 1, IsPublished = true, CreatedAt = DateTime.UtcNow },
                    new() { Id = Guid.NewGuid(), ModuleId = m7, Title = "Dimensions & Annotations", VideoUrl = videoUrl, DurationInSeconds = 540, Order = 2, IsPublished = true, CreatedAt = DateTime.UtcNow },
                };
                context.VideoLessons.AddRange(lessons);

                context.ResourceLinks.AddRange(new List<ResourceLink>
                {
                    new() { Id = Guid.NewGuid(), ModuleId = m4, Title = "Structural Engineering Cheat Sheet", Url = "https://example.com/sheets/structural.pdf", Type = "PDF", CreatedAt = DateTime.UtcNow },
                    new() { Id = Guid.NewGuid(), ModuleId = m6, Title = "AutoCAD Shortcuts & Commands", Url = "https://example.com/sheets/autocad.pdf", Type = "PDF", CreatedAt = DateTime.UtcNow },
                });

                await context.SaveChangesAsync();
            }
            else
            {
                course2Id = course2.Id;
                course3Id = course3.Id;
                
                var firstModule = await context.CourseModules.FirstOrDefaultAsync(m => m.CourseId == course2Id);
                if (firstModule != null)
                {
                    var firstLesson = await context.VideoLessons.FirstOrDefaultAsync(l => l.ModuleId == firstModule.Id);
                    if (firstLesson != null) l1 = firstLesson.Id;
                    var secondLesson = await context.VideoLessons.Skip(1).FirstOrDefaultAsync(l => l.ModuleId == firstModule.Id);
                    if (secondLesson != null) l2 = secondLesson.Id;
                }
            }

            // ── Projects (Design + Construction) ──────────────────────────────────
            if (!await context.Projects.AnyAsync())
            {
                context.Projects.AddRange(new List<Project>
            {
                // Design Projects
                new()
                {
                    Id = Guid.NewGuid(),
                    Title = "Heritage Hotel Interior Renovation",
                    Description = "Full interior redesign of a 5-star heritage hotel — 200 guest rooms, 3 restaurants, and the grand ballroom. Blended colonial-era architecture with contemporary comfort and smart room technology.",
                    ImageUrl = "https://images.unsplash.com/photo-1542314831-068cd1dbfeeb?w=800",
                    Category = "Design",
                    ClientName = "Grand Heritage Hotels Group",
                    Location = "Old Dhaka, Dhaka",
                    CompletionDate = DateTime.UtcNow.AddMonths(-9),
                    Status = "Completed",
                    VideoUrl = videoUrl,
                    ClientReview = "VDCBD exceeded our expectations. The blend of heritage aesthetics with modern amenities was masterfully executed.",
                    ClientReviewerName = "Kamal Hossain, CEO",
                    SecondaryImages = "https://images.unsplash.com/photo-1618221195710-dd6b41faaea6?w=800,https://images.unsplash.com/photo-1631049307264-da0ec9d70304?w=800",
                    IsPublished = true,
                    CreatedAt = DateTime.UtcNow.AddYears(-1).AddMonths(-3)
                },
                new()
                {
                    Id = Guid.NewGuid(),
                    Title = "Modern Living Space — Baridhara Diplomatic Zone",
                    Description = "Complete interior transformation of a 3500 sq ft luxury apartment. Minimalist Scandinavian design, custom joinery, automated blinds, and premium Italian marble finishing throughout.",
                    ImageUrl = "https://images.unsplash.com/photo-1600210492493-0946911123ea?w=800",
                    Category = "Design",
                    ClientName = "Private Client",
                    Location = "Baridhara, Dhaka",
                    CompletionDate = DateTime.UtcNow.AddMonths(-2),
                    Status = "Completed",
                    ClientReview = "We are thrilled with how our home turned out. Every detail was perfect.",
                    ClientReviewerName = "Fatima Rahman",
                    SecondaryImages = "https://images.unsplash.com/photo-1616486338812-3dadae4b4ace?w=800",
                    IsPublished = true,
                    CreatedAt = DateTime.UtcNow.AddMonths(-8)
                },
                new()
                {
                    Id = Guid.NewGuid(),
                    Title = "Corporate Office Interior — Banani Commercial Hub",
                    Description = "4,000 sq ft open-plan corporate office design with ergonomic workstations, glass conference rooms, breakout zones, and an executive lounge. Focused on employee well-being and productivity.",
                    ImageUrl = "https://images.unsplash.com/photo-1497366216548-37526070297c?w=800",
                    Category = "Design",
                    ClientName = "TechBridge Solutions Ltd.",
                    Location = "Banani, Dhaka",
                    Status = "Ongoing",
                    ClientReview = null,
                    IsPublished = true,
                    CreatedAt = DateTime.UtcNow.AddMonths(-3)
                },
                // Construction Projects
                new()
                {
                    Id = Guid.NewGuid(),
                    Title = "Skyline Commercial Building",
                    Description = "A 22-story mixed-use skyscraper in Dhaka's commercial district featuring earthquake-resistant structural systems, green-certified mechanical systems, and a distinctive glass curtain wall facade.",
                    ImageUrl = "https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?w=1200&auto=format&fit=crop&q=80",
                    Category = "Construction",
                    ClientName = "Skyline Holdings Ltd.",
                    Location = "Gulshan, Dhaka",
                    CompletionDate = DateTime.UtcNow.AddMonths(-6),
                    Status = "Completed",
                    VideoUrl = videoUrl,
                    ClientReview = "The structural execution was world-class. Delivered on time with zero compromise on safety standards.",
                    ClientReviewerName = "Rezaul Karim, Director",
                    SecondaryImages = "https://images.unsplash.com/photo-1541888946425-d81bb19240f5?w=800,https://images.unsplash.com/photo-1504307651254-35680f356dfd?w=800",
                    IsPublished = true,
                    CreatedAt = DateTime.UtcNow.AddYears(-1)
                },
                new()
                {
                    Id = Guid.NewGuid(),
                    Title = "The Riverside Luxury Residences",
                    Description = "A 120-unit premium residential complex along the Buriganga riverbank. Features bespoke interior packages, rooftop gardens, and a state-of-the-art community center.",
                    ImageUrl = "https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?w=800",
                    Category = "Construction",
                    ClientName = "Riverside Developers",
                    Location = "Keraniganj, Dhaka",
                    CompletionDate = DateTime.UtcNow.AddMonths(-3),
                    Status = "Completed",
                    ClientReview = "A landmark project for our company. The quality of construction was outstanding.",
                    ClientReviewerName = "Nahid Sultana, Managing Director",
                    IsPublished = true,
                    CreatedAt = DateTime.UtcNow.AddMonths(-18)
                },
                new()
                {
                    Id = Guid.NewGuid(),
                    Title = "Green Industrial Warehouse Complex",
                    Description = "A 40,000 sq ft industrial logistics hub built with solar panels, rainwater harvesting, and efficient spatial zoning to reduce energy consumption by 35%.",
                    ImageUrl = "https://images.unsplash.com/photo-1565793298595-6a879b1d9492?w=800",
                    Category = "Construction",
                    ClientName = "EcoLogix Bangladesh",
                    Location = "Gazipur Industrial Zone",
                    Status = "Ongoing",
                    VideoUrl = videoUrl,
                    IsPublished = true,
                    CreatedAt = DateTime.UtcNow.AddMonths(-6)
                },
                new()
                {
                    Id = Guid.NewGuid(),
                    Title = "Chittagong Highway Overpass Bridge",
                    Description = "Major infrastructure project — a 2.4km elevated highway overpass designed to ease traffic congestion at the city's primary commercial corridor. Reinforced concrete pier design with seismic resilience.",
                    ImageUrl = "https://images.unsplash.com/photo-1513828583688-c52646db42da?w=800",
                    Category = "Construction",
                    ClientName = "Bangladesh Highways Authority",
                    Location = "Chittagong",
                    Status = "Upcoming",
                    IsPublished = true,
                    CreatedAt = DateTime.UtcNow.AddMonths(-1)
                },
            });
            await context.SaveChangesAsync();
            }

            // ── CMS Content Blocks ────────────────────────────────────────────────
            context.ContentBlocks.AddRange(new List<ContentBlock>
            {
                new() { Id = Guid.NewGuid(), Identifier = "home-hero-title", Content = "Building Excellence, Engineering Trust", Type = "Text", IsActive = true, CreatedAt = DateTime.UtcNow },
                new() { Id = Guid.NewGuid(), Identifier = "home-hero-subtitle", Content = "Professional training, design & construction services — delivering projects with integrity across Bangladesh.", Type = "Text", IsActive = true, CreatedAt = DateTime.UtcNow },
                new() { Id = Guid.NewGuid(), Identifier = "home-hero-cta", Content = "Browse Trainings", Type = "Text", IsActive = true, CreatedAt = DateTime.UtcNow },
                new() { Id = Guid.NewGuid(), Identifier = "about-us-text", Content = "VDCBD is Bangladesh's premier training and construction platform for design and engineering professionals. Founded in 2020, we have trained over 2,000 students and delivered more than 50 landmark projects across the country.", Type = "Html", IsActive = true, CreatedAt = DateTime.UtcNow },
                new() { Id = Guid.NewGuid(), Identifier = "footer-tagline", Content = "Build Knowledge. Build Futures.", Type = "Text", IsActive = true, CreatedAt = DateTime.UtcNow },
                new() { Id = Guid.NewGuid(), Identifier = "contact-email", Content = "contact@vtclbd.com", Type = "Text", IsActive = true, CreatedAt = DateTime.UtcNow },
                new() { Id = Guid.NewGuid(), Identifier = "contact-phone", Content = "+880 1700-000000", Type = "Text", IsActive = true, CreatedAt = DateTime.UtcNow },
                new() { Id = Guid.NewGuid(), Identifier = "contact-address", Content = "House 12, Road 5, Dhanmondi, Dhaka 1205, Bangladesh", Type = "Text", IsActive = true, CreatedAt = DateTime.UtcNow },
                new() { Id = Guid.NewGuid(), Identifier = "stats-students", Content = "2500+", Type = "Text", IsActive = true, CreatedAt = DateTime.UtcNow },
                new() { Id = Guid.NewGuid(), Identifier = "stats-courses", Content = "15+", Type = "Text", IsActive = true, CreatedAt = DateTime.UtcNow },
                new() { Id = Guid.NewGuid(), Identifier = "stats-projects", Content = "50+", Type = "Text", IsActive = true, CreatedAt = DateTime.UtcNow },
                new() { Id = Guid.NewGuid(), Identifier = "stats-instructors", Content = "10+", Type = "Text", IsActive = true, CreatedAt = DateTime.UtcNow },
                new() { Id = Guid.NewGuid(), Identifier = "ai-chatbot-context", Content = "Victory Design & Construction (VDCBD) is a leading architectural design and structural consultancy firm in Bangladesh.\n\nBranches:\n- Main Branch: Eastern Kamalapur Complex, 2nd Floor, Office No 206, Kamalapur, Dhaka 1000.\n- Branch Office: Madhya Bazar, Chandina, Cumilla.\n\nContacts:\n- Phone: +88 01779481486, +88 01868785980\n- Email: victorydesign72@gmail.com\n\nServices Offered:\n1. Architectural Design\n2. Structural Design\n3. Interior Design\n4. Construction Management\n5. Engineering Consultancy\n6. Project Supervision\n7. Estimation & Costing\n8. Renovation & Space Planning\n\nAcademy Courses:\n- Structural Engineering & Revit (BDT 5,999) - Revit workflows, ETABS analysis, and structural detailing.\n- Site Engineering and Supervision (BDT 3,500) - Field supervision, calculations, and safety rules.", Type = "Text", IsActive = true, CreatedAt = DateTime.UtcNow },
            });

            await context.SaveChangesAsync();

            // ── Enrollment & Progress for Demo Student ────────────────────────────
            if (studentUser != null)
            {
                var alreadyEnrolled = await context.Enrollments
                    .AnyAsync(e => e.UserId == studentUser.Id && e.CourseId == course2Id);

                if (!alreadyEnrolled)
                {
                    context.Enrollments.Add(new Enrollment
                    {
                        Id = Guid.NewGuid(),
                        UserId = studentUser.Id,
                        CourseId = course2Id,
                        EnrolledAt = DateTime.UtcNow.AddDays(-20),
                        IsActive = true
                    });

                    context.Payments.Add(new PaymentRecord
                    {
                        Id = Guid.NewGuid(),
                        UserId = studentUser.Id,
                        CourseId = course2Id,
                        Amount = 5999,
                        Status = "Success",
                        TransactionId = "SEED_STR001",
                        PaymentMethod = "bKash",
                        PhoneNumber = "01712345678",
                        CreatedAt = DateTime.UtcNow.AddDays(-20)
                    });

                    // Mark first 2 lessons as complete for demo progress
                    context.LessonProgresses.AddRange(new[]
                    {
                        new LessonProgress { Id = Guid.NewGuid(), UserId = studentUser.Id, LessonId = l1, IsCompleted = true, CompletedAt = DateTime.UtcNow.AddDays(-18), CreatedAt = DateTime.UtcNow.AddDays(-18) },
                        new LessonProgress { Id = Guid.NewGuid(), UserId = studentUser.Id, LessonId = l2, IsCompleted = true, CompletedAt = DateTime.UtcNow.AddDays(-17), CreatedAt = DateTime.UtcNow.AddDays(-17) },
                    });

                    await context.SaveChangesAsync();
                }
            }

            // ── Seed FAQs ────────────────────────────────────────────────────────
            if (!await context.Faqs.AnyAsync())
            {
                context.Faqs.AddRange(new List<Faq>
                {
                    new()
                    {
                        Id = Guid.NewGuid(),
                        Question = "What services does Victory Design & Construction offer?",
                        Answer = "We offer a wide range of engineering and construction solutions, including architectural design, structural engineering & analysis, MEP coordination, interior design, quantity takeoff, and project supervision.",
                        DisplayOrder = 1,
                        IsPublished = true,
                        CreatedAt = DateTime.UtcNow
                    },
                    new()
                    {
                        Id = Guid.NewGuid(),
                        Question = "Do you comply with Bangladesh National Building Code (BNBC)?",
                        Answer = "Yes, absolutely. All our structural designs, architectural layouts, and engineering calculations are strictly compliant with the latest BNBC codes and municipal guidelines to ensure ultimate safety and approval.",
                        DisplayOrder = 2,
                        IsPublished = true,
                        CreatedAt = DateTime.UtcNow
                    },
                    new()
                    {
                        Id = Guid.NewGuid(),
                        Question = "Can I get a custom interior design package for my space?",
                        Answer = "Yes! We specialize in custom luxury interior design for both residential and commercial spaces. Our design package includes detailed 2D layouts, 3D renderings, and material specifications suited to your budget.",
                        DisplayOrder = 3,
                        IsPublished = true,
                        CreatedAt = DateTime.UtcNow
                    },
                    new()
                    {
                        Id = Guid.NewGuid(),
                        Question = "How do we get started with a new construction project?",
                        Answer = "You can schedule a consultation with our engineers directly via our contact page. We will assess your requirements, conduct a site survey, and prepare a detailed cost estimation and project blueprint for you.",
                        DisplayOrder = 4,
                        IsPublished = true,
                        CreatedAt = DateTime.UtcNow
                    }
                });
                await context.SaveChangesAsync();
            }

            // ── Seed Blog Posts ───────────────────────────────────────────────────
            if (!await context.BlogPosts.AnyAsync())
            {
                var adminUser = await context.Users.FirstOrDefaultAsync(u => u.Role == "Admin");
                context.BlogPosts.AddRange(new List<BlogPost>
                {
                    new()
                    {
                        Id = Guid.NewGuid(),
                        Title = "Understanding BNBC Building Codes for Safe Structures",
                        Slug = "understanding-bnbc-building-codes",
                        Summary = "A comprehensive guide on Bangladesh National Building Code (BNBC) design criteria and safety regulations.",
                        Content = "## Introduction to BNBC\n\nThe **Bangladesh National Building Code (BNBC)** establishes minimum standards for building construction. It ensures safety, structural integrity, and fire protection across Bangladesh.\n\n### Key Pillars of BNBC\n\n1. **Structural Integrity**: Designing columns, beams, and foundations to withstand load, wind, and seismic forces.\n2. **Fire Safety**: Incorporating fire exits, smoke detectors, and fire-resistant materials.\n3. **Sanitation & Drainage**: Proper plumbing and waste management designs to ensure healthy living environments.\n\n### Wind and Earthquake Loading\n\nAccording to BNBC, buildings in Bangladesh must be calculated using regional wind velocities (up to 260 km/h in coastal areas like Chittagong) and seismic zoning maps. The country is divided into four seismic zones, with Zone 4 (Sylhet/North-East) having the highest seismic risk.\n\n```text\n+-----------------------+-------------+\n| Seismic Zone          | Risk level  |\n+-----------------------+-------------+\n| Zone 1 (South-West)   | Low         |\n| Zone 2 (Central/Dhaka)| Medium      |\n| Zone 3 (North)        | High        |\n| Zone 4 (Sylhet)       | Very High   |\n+-----------------------+-------------+\n```\n\n*Victory Design & Construction ensures all designs follow these strict standards.*",
                        ImageUrl = "https://images.unsplash.com/photo-1541888946425-d81bb19240f5?auto=format&fit=crop&q=80&w=800",
                        IsPublished = true,
                        AuthorId = adminUser?.Id,
                        CreatedAt = DateTime.UtcNow,
                        UpdatedAt = DateTime.UtcNow
                    },
                    new()
                    {
                        Id = Guid.NewGuid(),
                        Title = "Top 5 Interior Design Trends in Modern Bangladesh Homes",
                        Slug = "top-5-interior-design-trends",
                        Summary = "Discover the latest trends in interior layouts, space planning, and materials for luxury flats in Dhaka.",
                        Content = "## Modern Interior Aesthetics\n\nUrban living in Dhaka requires clever space utilization combined with sophisticated aesthetics. Here are the top 5 interior trends we are implementing this year:\n\n### 1. Minimalist Scandinavian-Japandi Blend\nA blend of Japanese simplicity and Scandinavian comfort, highlighting raw wood grains, soft neutral hues, and functional decluttered spaces.\n\n### 2. Glass Partition Walls\nReplacing solid brick walls with sleek black steel-framed glass panels to maximize daylight inside narrow flats.\n\n### 3. Integrated Biophilic Design\nBringing nature indoors by constructing built-in planter boxes, green walls, and vertical gardens near balconies.\n\n### 4. Smart Multi-Functional Furniture\nUsing Murphy beds, pull-out study desks, and hidden cabinet storage to double the usable area in apartments.\n\n### 5. Ambient LED Profile Lighting\nReplacing harsh tube lights with hidden cove lighting, LED profiles, and dimmable smart lighting systems to create warmth.\n\n### Conclusion\n\nInvesting in a professional design increases property valuation and enhances daily comfort.",
                        ImageUrl = "https://images.unsplash.com/photo-1616486338812-3dadae4b4ace?auto=format&fit=crop&q=80&w=800",
                        IsPublished = true,
                        AuthorId = adminUser?.Id,
                        CreatedAt = DateTime.UtcNow,
                        UpdatedAt = DateTime.UtcNow
                    }
                });
                await context.SaveChangesAsync();
            }

            // ── Seminars ────────────────────────────────────────────────────────
            if (!await context.Seminars.AnyAsync())
            {
                context.Seminars.AddRange(new List<Seminar>
                {
                    new()
                    {
                        Id = Guid.NewGuid(),
                        Title = "RCC Building Structural Analysis Design & Detailing Mastercourse",
                        TitleBn = "আরসিসি বিল্ডিং স্ট্রাকচারাল এনালাইসিস ডিজাইন এবং ডিটেইলিং মাস্টারকোর্স",
                        DateText = "10 July 2026",
                        DateTextBn = "১০ জুলাই ২০২৬",
                        TimeText = "9:00 PM",
                        TimeTextBn = "৯:০০ PM",
                        Location = "ONLINE",
                        LocationBn = "অনলাইন",
                        IsFree = true,
                        StatusText = "Seminar time is coming soon 🚀",
                        StatusTextBn = "শুরু হতে বাকি",
                        FormUrl = "https://docs.google.com/forms/d/e/1FAIpQLSe-sample-form-1/viewform",
                        IsActive = true,
                        DisplayOrder = 1,
                        CreatedAt = DateTime.UtcNow
                    },
                    new()
                    {
                        Id = Guid.NewGuid(),
                        Title = "Professional AutoCAD Mastercourse (Civil & Arch)",
                        TitleBn = "প্রফেশনাল অটোক্যাড মাস্টারকোর্স (সিভিল ও আর্কিটেকচারাল)",
                        DateText = "10 July 2026",
                        DateTextBn = "১০ জুলাই ২০২৬",
                        TimeText = "8:00 PM",
                        TimeTextBn = "৮:০০ PM",
                        Location = "ONLINE",
                        LocationBn = "অনলাইন",
                        IsFree = true,
                        StatusText = "Seminar time is coming soon 🚀",
                        StatusTextBn = "শুরু হতে বাকি",
                        FormUrl = "https://docs.google.com/forms/d/e/1FAIpQLSe-sample-form-2/viewform",
                        IsActive = true,
                        DisplayOrder = 2,
                        CreatedAt = DateTime.UtcNow
                    },
                    new()
                    {
                        Id = Guid.NewGuid(),
                        Title = "Professional Architectural BIM Modeling Mastercourse",
                        TitleBn = "প্রফেশনাল আর্কিটেকচারাল বিআইএম মডেলিং মাস্টারকোর্স",
                        DateText = "13 July 2026",
                        DateTextBn = "১৩ জুলাই ২০২৬",
                        TimeText = "9:00 PM",
                        TimeTextBn = "৯:০০ PM",
                        Location = "ONLINE",
                        LocationBn = "অনলাইন",
                        IsFree = true,
                        StatusText = "Seminar time is coming soon 🚀",
                        StatusTextBn = "শুরু হতে বাকি",
                        FormUrl = "https://docs.google.com/forms/d/e/1FAIpQLSe-sample-form-3/viewform",
                        IsActive = true,
                        DisplayOrder = 3,
                        CreatedAt = DateTime.UtcNow
                    },
                    new()
                    {
                        Id = Guid.NewGuid(),
                        Title = "RCC Bridge Design Analysis Mastercourse",
                        TitleBn = "আরসিসি ব্রিজ ডিজাইন এনালাইসিস মাস্টারকোর্স",
                        DateText = "14 July 2026",
                        DateTextBn = "১৪ জুলাই ২০২৬",
                        TimeText = "8:00 PM",
                        TimeTextBn = "৮:০০ PM",
                        Location = "ONLINE",
                        LocationBn = "অনলাইন",
                        IsFree = true,
                        StatusText = "Seminar time is coming soon 🚀",
                        StatusTextBn = "শুরু হতে বাকি",
                        FormUrl = "https://docs.google.com/forms/d/e/1FAIpQLSe-sample-form-4/viewform",
                        IsActive = true,
                        DisplayOrder = 4,
                        CreatedAt = DateTime.UtcNow
                    }
                });
                await context.SaveChangesAsync();
            }
        }
    }
}
