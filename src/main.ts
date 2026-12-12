import { ProjectsManager } from "@components/ProjectsManager";
import { GitHubAPI } from "@utils/GitHubAPI";
import type { ParticlesSystem } from "@components/ParticlesSystem";
import { AnimationsController } from "@components/AnimationsController";
import { UIComponents } from "@components/UIComponents";
import { ExperienceTimeline } from "@components/ExperienceTimeline";
import { ContactForm } from "@components/ContactForm";
import { i18n } from "@utils/i18n";
import "./styles/main.css";

class Portfolio {
  private projectsManager: ProjectsManager;
  private githubAPI: GitHubAPI;
  private particlesSystem: ParticlesSystem | null = null;
  private animationsController: AnimationsController;
  private uiComponents: UIComponents;
  private experienceTimeline: ExperienceTimeline | null = null;
  private contactForm: ContactForm | null = null;

  constructor() {
    this.projectsManager = new ProjectsManager();
    this.githubAPI = new GitHubAPI("ariel323");
    this.animationsController = new AnimationsController();
    this.uiComponents = new UIComponents(this.projectsManager, this.githubAPI);
  }

  /**
   * Initialize the portfolio
   */
  async init(): Promise<void> {
    try {
      // Force scroll to top on page load
      window.scrollTo(0, 0);

      // Show loading state
      // Show crawlable content immediately; loading is non-blocking.

      // Load data
      await this.projectsManager.loadData();
      // Initialize particles background
      void this.initParticles();

      // Render all components
      await this.renderComponents();
      this.updateStaticText();

       // Initialize animations
       this.animationsController.init();
       // Initialize contact form
       this.contactForm = new ContactForm();
       this.contactForm.init();
      // Setup event listeners
      this.setupEventListeners();

      // Hide loader
      this.hideLoader();

      // Fetch GitHub data from API
      this.loadGitHubData();
    } catch (error) {
      console.error("❌ Error initializing portfolio:", error);
      this.hideLoader();
      this.showError("Failed to load portfolio. Please refresh the page.");
    }
  }

  /**
   * Initialize particles system
   */
  private async initParticles(): Promise<void> {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    await new Promise<void>((resolve) => setTimeout(resolve, 250));
    const container = document.getElementById("particles-container");
    if (!container) {
      
      return;
    }

    try {
      const { ParticlesSystem } = await import("@components/ParticlesSystem");
      this.particlesSystem = new ParticlesSystem({
        container,
        particleCount: window.innerWidth < 768 ? 40 : 100,
        particleColor: 0xf59e0b,
        particleSize: 2,
        connectionDistance: 120,
        mouseRadius: 100,
      });
      this.particlesSystem.start();
      
    } catch (error) {
      console.error("Error initializing particles:", error);
    }
  }

  /**
   * Render all UI components
   */
private async renderComponents(): Promise<void> {
     // Render profile section
     this.uiComponents.renderProfile();

     // Render skills section
     this.uiComponents.renderSkills();

     // Render experience timeline
     this.renderExperienceTimeline();

     // Render projects with filters
     this.uiComponents.renderProjectsWithFilters();

     // Render experience
     this.uiComponents.renderExperience();
   }

   /**
    * Render experience timeline section
    */
  private renderExperienceTimeline(): void {
    const data = this.projectsManager.getData();

    // Only render if data is available
    if (data?.experiences && data?.education && data?.certifications) {
      this.experienceTimeline = new ExperienceTimeline({
        experiences: data.experiences,
        education: data.education,
        certifications: data.certifications,
      });
      this.experienceTimeline.render();
      
    } else {
      
    }
  }

  /**
   * Load GitHub data from API to update with real data
   */
private async loadGitHubData(): Promise<void> {
    try {
      const repos = await this.githubAPI.fetchRepositories();
      if (!repos.length) return;

      const stats = this.githubAPI.buildStatsFromRepos(repos);

      this.uiComponents.renderGitHubSkills(stats.languages, stats.totalRepos);
      this.uiComponents.renderGitHubStats(stats);
      this.uiComponents.renderGitHubRepositories(repos);
      this.uiComponents.updateProjectsWithGitHubData(repos);
    } catch {
      // API unavailable — section stays as loading/empty
    }
  }

  /**
   * Setup event listeners
   */
  private setupEventListeners(): void {
    this.setupLanguageToggle();

    const resumeMenu = document.querySelector<HTMLDetailsElement>(".header__resume-menu");
    if (resumeMenu) {
      document.addEventListener("click", (event) => {
        if (event.target instanceof Node && !resumeMenu.contains(event.target)) {
          resumeMenu.open = false;
        }
      });
      resumeMenu.addEventListener("keydown", (event) => {
        if (event.key === "Escape" && resumeMenu.open) {
          resumeMenu.open = false;
          resumeMenu.querySelector("summary")?.focus();
        }
      });
      resumeMenu.querySelectorAll("a").forEach((link) => {
        link.addEventListener("click", () => { resumeMenu.open = false; });
      });
    }

    // Smooth scroll for navigation
    document.querySelectorAll('a[href^="#"]').forEach((anchor) => {
      anchor.addEventListener("click", (e) => {
        e.preventDefault();
        const target = anchor.getAttribute("href");
        if (target) {
          const element = document.querySelector(target);
          element?.scrollIntoView({ behavior: "smooth" });
        }
      });
    });

    // Mobile menu toggle
    const mobileToggle = document.getElementById("mobile-toggle");
    const mobileMenu = document.querySelector(".header__menu");
    const mobileOverlay = document.getElementById("menu-overlay");

    if (mobileToggle && mobileMenu && mobileOverlay) {
      const closeMobileMenu = () => {
        mobileMenu.classList.remove("header__menu--active");
        mobileOverlay.classList.remove("header__overlay--active");
        mobileToggle.classList.remove("header__mobile-toggle--active");
      };

      const openMobileMenu = () => {
        mobileMenu.classList.add("header__menu--active");
        mobileOverlay.classList.add("header__overlay--active");
        mobileToggle.classList.add("header__mobile-toggle--active");
      };

      mobileToggle.addEventListener("click", () => {
        const isActive = mobileMenu.classList.contains("header__menu--active");

        if (isActive) {
          closeMobileMenu();
        } else {
          openMobileMenu();
        }
      });

      // Close menu when clicking overlay
      mobileOverlay.addEventListener("click", closeMobileMenu);

      // Close menu when clicking the X button (pseudo-element area)
      mobileMenu.addEventListener("click", (e) => {
        const mouseEvent = e as MouseEvent;
        const rect = mobileMenu.getBoundingClientRect();
        const closeButtonArea = {
          left: rect.right - 60,
          right: rect.right - 12,
          top: rect.top + 12,
          bottom: rect.top + 60,
        };

        const x = mouseEvent.clientX;
        const y = mouseEvent.clientY;

        if (
          x >= closeButtonArea.left &&
          x <= closeButtonArea.right &&
          y >= closeButtonArea.top &&
          y <= closeButtonArea.bottom
        ) {
          closeMobileMenu();
        }
      });

      // Close menu when clicking a nav link
      document.querySelectorAll(".header__menu__link").forEach((link) => {
        link.addEventListener("click", closeMobileMenu);
      });
    }

    // Theme toggle (if implemented)
    const themeToggle = document.getElementById("theme-toggle");
    if (themeToggle) {
      themeToggle.addEventListener("click", () => {
        this.toggleTheme();
      });
    }

    // Copy to clipboard for code snippets
    document.querySelectorAll(".copy-btn").forEach((btn) => {
      btn.addEventListener("click", (e) => {
        const target = e.target as HTMLElement;
        const code = target.previousElementSibling?.textContent;
        if (code) {
          this.copyToClipboard(code);
          this.showNotification("Copied to clipboard!");
        }
      });
    });
  }

  /**
   * Toggle theme
   */
  private toggleTheme(): void {
    const body = document.body;
    const currentTheme = body.getAttribute("data-theme");
    const newTheme = currentTheme === "dark" ? "light" : "dark";

    body.setAttribute("data-theme", newTheme);
    localStorage.setItem("theme", newTheme);

    this.showNotification(
        i18n.t("common.themeToggled", { theme: newTheme })
      );
  }

  /**
   * Copy text to clipboard
   */
  private copyToClipboard(text: string): void {
    navigator.clipboard.writeText(text).catch((err) => {
      console.error("Failed to copy:", err);
    });
  }

  /**
   * Show notification
   */
  private showNotification(message: string, duration: number = 3000): void {
    const notification = document.createElement("div");
    notification.className = "notification";
    notification.textContent = message;
    document.body.appendChild(notification);

    setTimeout(() => {
      notification.classList.add("show");
    }, 10);

    setTimeout(() => {
      notification.classList.remove("show");
      setTimeout(() => {
        document.body.removeChild(notification);
      }, 300);
    }, duration);
  }

  /**
   * Hide loader
   */
  private hideLoader(): void {
    const loader = document.getElementById("loader");
    if (loader) {
      setTimeout(() => {
        loader.style.opacity = "0";
        setTimeout(() => {
          loader.style.display = "none";
        }, 300);
      }, 500);
    }
  }

  /**
   * Show error message
   */
  private showError(message: string): void {
    const errorDiv = document.createElement("div");
    errorDiv.className = "error-message";
    errorDiv.textContent = message;
    document.body.appendChild(errorDiv);
  }

  /**
   * Setup language toggle
   */
  private setupLanguageToggle(): void {
    const langToggle = document.getElementById("lang-toggle");
    const langLabel = document.getElementById("lang-label");

    const next = i18n.getLanguage() === "es" ? "en" : "es";
    if (langToggle instanceof HTMLAnchorElement) {
      langToggle.href = next === "es" ? "/es/" : "/";
    }
    if (langLabel) langLabel.textContent = next.toUpperCase();

    this.updateHtmlLang();
  }

  /**
   * Update static HTML elements with data-i18n attributes
   */
  private updateStaticText(): void {
    document.querySelectorAll("[data-i18n]").forEach((element) => {
      const key = element.getAttribute("data-i18n");
      if (!key) return;

      const translation = i18n.t(key);
      if (translation && translation !== key) {
        element.innerHTML = translation;
      }
    });

    document.querySelectorAll("[data-i18n-attr]").forEach((element) => {
      const mapping = element.getAttribute("data-i18n-attr");
      if (!mapping) return;

      const [attrName, translationKey] = mapping.split(":").map((part) => part.trim());
      if (!attrName || !translationKey) return;

      const translation = i18n.t(translationKey);
      if (translation && translation !== translationKey) {
        element.setAttribute(attrName, translation);
      }
    });
  }

  /**
   * Update HTML lang attribute
   */
  private updateHtmlLang(): void {
    const html = document.documentElement;
    html.setAttribute("lang", i18n.getLanguage());
    html.setAttribute("data-lang", i18n.getLanguage());
  }

  /**
   * Cleanup resources
   */
destroy(): void {
     if (this.particlesSystem) {
       this.particlesSystem.destroy();
     }
     this.animationsController.destroy();
   }
}

// Initialize portfolio when DOM is ready
document.addEventListener("DOMContentLoaded", () => {
  const portfolio = new Portfolio();
  portfolio.init();

  // Cleanup on page unload
  window.addEventListener("beforeunload", () => {
    portfolio.destroy();
  });
});

// Hot module replacement for development
if (import.meta.hot) {
  import.meta.hot.accept();
}
