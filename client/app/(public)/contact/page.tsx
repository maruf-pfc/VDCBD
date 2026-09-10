"use client";

import { useState, Suspense } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import { useSearchParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { serviceService } from "@/services/service.service";
import {
  RiMailLine,
  RiPhoneLine,
  RiMapPinLine,
  RiSendPlaneFill,
  RiCheckDoubleLine,
  RiBuildingLine,
  RiCalendarEventLine,
} from "react-icons/ri";
import dynamic from "next/dynamic";
import { useTranslation } from "@/hooks/useTranslation";
import { CmsContent } from "@/components/cms-content";
import { FaqAccordion } from "@/components/faq-accordion";

const ContactMap = dynamic(() => import("@/components/contact-map"), {
  ssr: false,
  loading: () => (
    <div className="w-full h-full bg-zinc-500/5 flex flex-col items-center justify-center text-sm text-muted-foreground gap-3 animate-pulse">
      <div className="w-8 h-8 rounded-full border-2 border-primary border-t-transparent animate-spin"></div>
      Loading Interactive Map...
    </div>
  ),
});

const schema = z.object({
  name: z.string().min(2, "Name must be at least 2 characters"),
  email: z.string().email("Invalid email address"),
  serviceId: z.string().optional(),
  subject: z.string().min(3, "Subject must be at least 3 characters"),
  message: z.string().min(10, "Message must be at least 10 characters"),
});

type ContactForm = z.infer<typeof schema>;

function ContactContent() {
  const [submitted, setSubmitted] = useState(false);
  const [activeBranch, setActiveBranch] = useState<"dhaka" | "cumilla">("dhaka");
  const { t, language } = useTranslation();
  const searchParams = useSearchParams();
  const serviceIdParam = searchParams.get("serviceId");
  const subjectParam = searchParams.get("subject");

  const { data: servicesData } = useQuery({
    queryKey: ["services-contact"],
    queryFn: () => serviceService.getAll(true),
  });
  const services = servicesData?.data ?? [];

  const { register, handleSubmit, reset, formState: { errors, isSubmitting } } = useForm<ContactForm>({
    resolver: zodResolver(schema),
    defaultValues: {
      serviceId: serviceIdParam || "",
      subject: subjectParam || "",
    }
  });

  const onSubmit = async (data: ContactForm) => {
    try {
      const selectedService = services.find(s => s.id === data.serviceId);
      const response = await fetch("https://api.web3forms.com/submit", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify({
          access_key: process.env.NEXT_PUBLIC_WEB3FORMS_ACCESS_KEY,
          name: data.name,
          email: data.email,
          subject: data.subject,
          service: selectedService ? selectedService.title : "General Inquiry",
          message: data.message,
        }),
      });

      const result = await response.json();
      
      if (result.success) {
        setSubmitted(true);
        toast.success(
          language === "en"
            ? "Thank you! Your message has been received. Our team will get back to you shortly."
            : "ধন্যবাদ! আপনার বার্তাটি আমরা পেয়েছি। আমাদের টিম খুব দ্রুত আপনার সাথে যোগাযোগ করবে।"
        );
        reset();
      } else {
        toast.error(
          language === "en"
            ? "Submission failed: " + (result.message || "Please try again later.")
            : "সাবমিশন ব্যর্থ হয়েছে: " + (result.message || "অনুগ্রহ করে পরে আবার চেষ্টা করুন।")
        );
      }
    } catch (err) {
      toast.error(
        language === "en"
          ? "Something went wrong. Please check your connection."
          : "কিছু ভুল হয়েছে। অনুগ্রহ করে আপনার সংযোগটি যাচাই করুন।"
      );
    }
  };

  return (
    <div className="contact-gsap-load space-y-16 py-16">
      {/* ── Hero Header ───────────────────────────────────────────────────── */}
      <section
        className="relative pt-24 pb-12 overflow-hidden"
        style={{
          background:
            "radial-gradient(ellipse 70% 50% at 50% -10%, hsl(var(--primary) / 0.12), transparent)",
        }}
      >
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 text-center space-y-4">
          <span className="inline-block px-4 py-1.5 rounded-full border border-primary/20 bg-primary/5 text-primary text-xs font-bold uppercase tracking-wider">
            {language === "en" ? "Victory Design & Construction" : "ভিক্টরি ডিজাইন অ্যান্ড কনস্ট্রাকশন"}
          </span>
          <h1 className="text-4xl sm:text-5xl font-extrabold tracking-tight text-heading">
            {language === "en" ? (
              <>
                Let’s Build Something{" "}
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-primary to-secondary">
                  Exceptional Together
                </span>
              </>
            ) : (
              <>
                আসুন একসাথে{" "}
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-primary to-secondary">
                  অসাধারণ কিছু গড়ি
                </span>
              </>
            )}
          </h1>
          <p className="max-w-2xl mx-auto text-sm sm:text-base text-muted-foreground leading-relaxed">
            {language === "en"
              ? "Get in touch with Victory Design & Construction for professional engineering, architectural, and construction consultancy services."
              : "পেশাদার ইঞ্জিনিয়ারিং, আর্কিটেকচারাল এবং কনস্ট্রাকশন কনসালটেন্সি সেবার জন্য ভিক্টরি ডিজাইন অ্যান্ড কনস্ট্রাকশনের সাথে যোগাযোগ করুন।"}
          </p>
        </div>
      </section>

      {/* ── Main Content Split ────────────────────────────────────────────── */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-5 gap-12">
          
          {/* Info Side (2 cols) */}
          <div className="lg:col-span-2 space-y-8">
            <div className="space-y-3">
              <h2 className="text-2xl font-bold text-heading">{language === "en" ? "Contact Information" : "যোগাযোগের তথ্য"}</h2>
              <p className="text-sm text-muted-foreground leading-relaxed">
                {language === "en"
                  ? "Connect with our head office in Dhaka or consult our regional engineers at our branch office."
                  : "ঢাকার প্রধান কার্যালয় অথবা আমাদের ব্র্যাঞ্চ অফিসের রিজিওনাল ইঞ্জিনিয়ারদের সাথে কথা বলুন।"}
              </p>
            </div>

            <div className="space-y-6">
              {/* Office Locations */}
              <div className="flex gap-4 items-start rounded-2xl border border-border p-5 bg-card shadow-sm hover:border-primary/30 transition-all duration-300">
                <div className="w-10 h-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
                  <RiMapPinLine className="text-xl" />
                </div>
                <div className="w-full">
                  <h4 className="font-bold text-sm text-heading mb-1">{language === "en" ? "Office Locations" : "অফিস লোকেশন"}</h4>
                  <CmsContent
                    identifier="contact-office-address"
                    fallback={
                      language === "en"
                        ? `Main Branch: Eastern Kamalapur Complex, 2nd Floor, Office No 206, Kamalapur, Dhaka 1000.\nCumilla Branch: Madhya Bazar, Chandina, Cumilla.`
                        : `প্রধান শাখা: ইস্টার্ন কমলাপুর কমপ্লেক্স, ৩য় তলা (২য় ফ্লোর), অফিস নং ২০৬, কমলাপুর, ঢাকা ১০০০।\nকুমিল্লা শাখা: মধ্য বাজার, চান্দিনা, কুমিল্লা।`
                    }
                    className="text-xs sm:text-sm text-muted-foreground leading-relaxed whitespace-pre-line"
                    as="div"
                  />
                  <div className="flex gap-2 mt-4">
                    <button
                      type="button"
                      onClick={() => setActiveBranch("dhaka")}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all shadow-sm cursor-pointer ${
                        activeBranch === "dhaka"
                          ? "bg-primary text-primary-foreground scale-105"
                          : "bg-muted text-muted-foreground hover:text-foreground"
                      }`}
                    >
                      {language === "en" ? "Dhaka (Main)" : "ঢাকা (প্রধান শাখা)"}
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveBranch("cumilla")}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all shadow-sm cursor-pointer ${
                        activeBranch === "cumilla"
                          ? "bg-secondary text-secondary-foreground scale-105"
                          : "bg-muted text-muted-foreground hover:text-foreground"
                      }`}
                    >
                      {language === "en" ? "Cumilla Branch" : "কুমিল্লা শাখা"}
                    </button>
                  </div>
                </div>
              </div>

              {/* Phone Contacts */}
              <div className="flex gap-4 items-start rounded-2xl border border-border p-5 bg-card shadow-sm hover:border-primary/30 transition-all duration-300">
                <div className="w-10 h-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
                  <RiPhoneLine className="text-xl" />
                </div>
                <div>
                  <h4 className="font-bold text-sm text-heading">{language === "en" ? "Call Support" : "ফোন সাপোর্ট"}</h4>
                  <p className="text-xs sm:text-sm text-foreground font-semibold mt-1">
                    +88 01779481486
                  </p>
                  <p className="text-xs sm:text-sm text-foreground font-semibold">
                    +88 01868785980
                  </p>
                </div>
              </div>

              {/* Email & Web */}
              <div className="flex gap-4 items-start rounded-2xl border border-border p-5 bg-card shadow-sm hover:border-secondary/30 transition-all duration-300">
                <div className="w-10 h-10 rounded-xl bg-secondary/10 text-secondary flex items-center justify-center shrink-0">
                  <RiMailLine className="text-xl" />
                </div>
                <div>
                  <h4 className="font-bold text-sm text-heading">{language === "en" ? "Online Support" : "অনলাইন সাপোর্ট"}</h4>
                  <p className="text-xs sm:text-sm text-muted-foreground mt-1">
                    Email: <a href="mailto:victorydesign72@gmail.com" className="text-primary hover:underline font-medium">victorydesign72@gmail.com</a>
                  </p>
                  <p className="text-xs sm:text-sm text-muted-foreground">
                    Web: <a href="http://www.victorydesign.com" target="_blank" rel="noreferrer" className="text-secondary hover:underline font-medium">www.victorydesign.com</a>
                  </p>
                </div>
              </div>



            </div>
          </div>

          {/* Form Side (3 cols) */}
          <div className="lg:col-span-3">
            <div className="rounded-3xl border border-border bg-card p-6 sm:p-8 shadow-sm blueprint-corners">
              <div className="blueprint-corners-inner" />
              {submitted ? (
                <div className="text-center py-12 space-y-4">
                  <div className="w-16 h-16 rounded-full bg-green-500/10 text-green-500 flex items-center justify-center mx-auto text-3xl">
                    <RiCheckDoubleLine />
                  </div>
                  <h3 className="text-xl font-bold text-heading">{language === "en" ? "Message Sent!" : "বার্তা পাঠানো হয়েছে!"}</h3>
                  <p className="text-sm text-muted-foreground max-w-sm mx-auto">
                    {language === "en"
                      ? "Your inquiry has been successfully transmitted. Our design consultants will review your estimation request and contact you."
                      : "আপনার অনুসন্ধানটি সফলভাবে পাঠানো হয়েছে। আমাদের ডিজাইন কনসালটেন্টরা আপনার রিকোয়েস্ট পর্যালোচনা করে যোগাযোগ করবেন।"}
                  </p>
                  <button
                    onClick={() => setSubmitted(false)}
                    className="inline-flex items-center gap-1.5 text-xs text-primary font-bold hover:underline cursor-pointer"
                  >
                    {language === "en" ? "Send another message" : "অন্য বার্তা পাঠান"}
                  </button>
                </div>
              ) : (
                <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
                  <div>
                    <h3 className="font-bold text-lg text-heading">{language === "en" ? "Send Us a Message" : "আমাদের বার্তা পাঠান"}</h3>
                    <p className="text-xs text-muted-foreground mt-1">
                      {language === "en"
                        ? "Have a project in mind or need professional consultation? Fill out the form below and our team will get back to you as soon as possible."
                        : "মনে কোনো প্রজেক্ট আছে বা পেশাদার পরামর্শ প্রয়োজন? নিচের ফর্মটি পূরণ করুন এবং আমাদের টিম যত দ্রুত সম্ভব আপনার সাথে যোগাযোগ করবে।"}
                    </p>
                  </div>
                  
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {/* Name */}
                    <div className="space-y-1.5">
                      <label className="text-xs font-semibold text-muted-foreground">{language === "en" ? "Your Name" : "আপনার নাম"}</label>
                      <input
                        type="text"
                        {...register("name")}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-border bg-background text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all text-foreground"
                      />
                      {errors.name && <p className="text-xs text-destructive">{errors.name.message}</p>}
                    </div>

                    {/* Email */}
                    <div className="space-y-1.5">
                      <label className="text-xs font-semibold text-muted-foreground">{language === "en" ? "Your Email" : "আপনার ইমেইল"}</label>
                      <input
                        type="email"
                        {...register("email")}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-border bg-background text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all text-foreground"
                      />
                      {errors.email && <p className="text-xs text-destructive">{errors.email.message}</p>}
                    </div>
                  </div>

                  {/* Service Selector */}
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-muted-foreground">
                      {language === "en" ? "Interested Service" : "আগ্রহী সেবা"}
                    </label>
                    <select
                      {...register("serviceId")}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-border bg-background text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all text-foreground"
                    >
                      <option value="">{language === "en" ? "General Inquiry / Other" : "সাধারণ জিজ্ঞাসা / অন্যান্য"}</option>
                      {services.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.title}
                        </option>
                      ))}
                    </select>
                    {errors.serviceId && <p className="text-xs text-destructive">{errors.serviceId.message}</p>}
                  </div>

                  {/* Subject */}
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-muted-foreground">{language === "en" ? "Subject" : "বিষয়"}</label>
                    <input
                      type="text"
                      {...register("subject")}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-border bg-background text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all text-foreground"
                    />
                    {errors.subject && <p className="text-xs text-destructive">{errors.subject.message}</p>}
                  </div>

                  {/* Message */}
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-muted-foreground">{language === "en" ? "Message / Project Description" : "বার্তা / প্রজেক্টের বিবরণ"}</label>
                    <textarea
                      rows={5}
                      {...register("message")}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-border bg-background text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all resize-none text-foreground"
                    />
                    {errors.message && <p className="text-xs text-destructive">{errors.message.message}</p>}
                  </div>

                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="w-full py-3 rounded-xl bg-primary text-primary-foreground font-bold text-sm hover:opacity-95 transition-all flex items-center justify-center gap-2 shadow-md shadow-primary/15 cursor-pointer"
                  >
                    {isSubmitting ? (language === "en" ? "Sending..." : "পাঠানো হচ্ছে...") : (
                      <>
                        <RiSendPlaneFill /> {language === "en" ? "Send Inquiry" : "বার্তা পাঠান"}
                      </>
                    )}
                  </button>
                </form>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* ── Interactive Map Embed ─────────────────────────────── */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="rounded-3xl border border-border overflow-hidden h-96 shadow-sm hover:border-primary/20 transition-all duration-300">
          <ContactMap
            center={activeBranch === "dhaka" ? [23.7313247, 90.4248537] : [23.4833, 91.0083]}
            activeBranch={activeBranch}
          />
        </div>
      </section>

      {/* ── FAQ Section ───────────────────────────────────────────────────── */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center space-y-12">
        <div className="space-y-4 max-w-xl mx-auto">
          <span className="inline-block px-3 py-1 rounded-full bg-primary/10 border border-primary/20 text-primary text-[10px] font-heading font-bold uppercase tracking-wider">
            {language === "en" ? "Common Questions" : "সাধারণ প্রশ্নসমূহ"}
          </span>
          <h2 className="text-2xl sm:text-3xl font-heading font-extrabold tracking-tight text-heading">
            {language === "en" ? "Frequently Asked Questions" : "সচরাচর জিজ্ঞাস্য প্রশ্নাবলী"}
          </h2>
          <p className="text-xs text-muted-foreground leading-relaxed font-sans">
            {language === "en"
              ? "Have questions before getting started? Browse our common answers or submit your inquiry below."
              : "শুরু করার আগে কোনো প্রশ্ন আছে? আমাদের সাধারণ প্রশ্নোত্তরের তালিকা দেখুন অথবা নিচে আপনার জিজ্ঞাসাটি সাবমিট করুন।"}
          </p>
        </div>
        <FaqAccordion />
      </section>

      {/* ── CTA Banner ────────────────────────────────────────────────────── */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="relative rounded-3xl overflow-hidden bg-primary text-white p-8 sm:p-12 md:p-16 shadow-xl border border-primary/20">
          
          {/* Concentric rings on the right */}
          <div className="absolute -right-32 top-1/2 -translate-y-1/2 w-[700px] h-[700px] rounded-full bg-white/[0.03] pointer-events-none" />
          <div className="absolute -right-24 top-1/2 -translate-y-1/2 w-[580px] h-[580px] rounded-full bg-white/[0.06] pointer-events-none" />
          <div className="absolute -right-16 top-1/2 -translate-y-1/2 w-[460px] h-[460px] rounded-full bg-white/[0.09] pointer-events-none" />
          <div className="absolute -right-8 top-1/2 -translate-y-1/2 w-[340px] h-[340px] rounded-full bg-white/[0.12] pointer-events-none" />
          <div className="absolute right-0 top-1/2 -translate-y-1/2 w-[220px] h-[220px] rounded-full bg-white/[0.15] pointer-events-none" />
          <div className="absolute right-8 top-1/2 -translate-y-1/2 w-[100px] h-[100px] rounded-full bg-white/[0.18] pointer-events-none" />

          <div className="relative z-10 max-w-2xl space-y-6 text-left">
            <h2 className="text-3xl sm:text-4xl font-heading font-extrabold tracking-tight text-white leading-tight">
              {language === "en" ? "Let's Get In Touch." : "আসুন যোগাযোগ করি।"}
            </h2>
            
            <p className="text-xs sm:text-sm text-white/85 leading-relaxed font-sans max-w-xl">
              {language === "en"
                ? "We are committed to delivering innovative design solutions, quality construction, and reliable engineering consultancy tailored to your needs."
                : "আমরা আপনার প্রয়োজন অনুযায়ী উদ্ভাবনী ডিজাইন সলিউশন, মানসম্মত নির্মাণ এবং নির্ভরযোগ্য ইঞ্জিনিয়ারিং পরামর্শ প্রদানে প্রতিশ্রুতিবদ্ধ।"}
            </p>
            
            <div className="flex flex-wrap gap-4 pt-2">
              <a
                href="tel:+8801779481486"
                className="inline-flex items-center justify-between gap-3 px-6 py-3 rounded-full bg-zinc-950 text-white hover:bg-zinc-900 transition-all hover:scale-105 duration-200 text-xs font-heading font-bold uppercase tracking-wider shadow-lg cursor-pointer"
              >
                <span>{language === "en" ? "Call Our Engineers Now" : "আমাদের ইঞ্জিনিয়ারদের কল করুন"}</span>
                <span className="w-3.5 h-3.5 rounded-full bg-gradient-to-tr from-zinc-500 via-zinc-200 to-zinc-100 shadow-[inset_-1px_-1px_2px_rgba(0,0,0,0.6),0_1px_1px_rgba(255,255,255,0.4)]" />
              </a>
              <a
                href="https://calendly.com/mmsmaruf-official/new-meeting"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-between gap-3 px-6 py-3 rounded-full bg-zinc-950 text-white hover:bg-zinc-900 transition-all hover:scale-105 duration-200 text-xs font-heading font-bold uppercase tracking-wider shadow-lg cursor-pointer"
              >
                <span>{language === "en" ? "Schedule a Meeting" : "মিটিং সিডিউল করুন"}</span>
                <span className="w-3.5 h-3.5 rounded-full bg-gradient-to-tr from-zinc-500 via-zinc-200 to-zinc-100 shadow-[inset_-1px_-1px_2px_rgba(0,0,0,0.6),0_1px_1px_rgba(255,255,255,0.4)]" />
              </a>
            </div>
          </div>
        </div>
      </section>

    </div>
  );
}

export default function ContactPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="flex flex-col items-center gap-3 text-muted-foreground text-sm font-medium">
          <div className="w-8 h-8 rounded-full border-2 border-primary border-t-transparent animate-spin" />
          Loading Contact Form...
        </div>
      </div>
    }>
      <ContactContent />
    </Suspense>
  );
}
