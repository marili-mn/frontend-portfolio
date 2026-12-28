import { projects } from '../data/projectsData.js';
import { translationService } from '../services/TranslationService.js';

// Older projects stay hidden until the visitor asks for them
const VISIBLE_PROJECTS = 6;

export class ProjectsTimeline extends HTMLElement {
  constructor() {
    super();
    this.expanded = false;
    this.animations = [];
  }

  connectedCallback() {
    this.render();
    this.initAnimations();
    window.addEventListener('language-changed', () => this.updateTexts());
  }

  updateTexts() {
    // Los nodos HEAD y ROOT podrían necesitar traducción si decides cambiar el texto técnico
    // Por ahora son "técnicos" (inglés universal), así que no es crítico, 
    // pero re-renderizamos por si acaso.
    this.render();
    this.initAnimations();
  }

  render() {
    // Projects are already sorted Newest -> Oldest in data
    const items = projects.map((project, index) => `
      <div class="timeline-item${index >= VISIBLE_PROJECTS ? ' timeline-item--older' : ''}" data-animate-item>
        <div class="timeline-connector"></div>
        <project-card data-project='${JSON.stringify(project)}'></project-card>
      </div>
    `).join('');

    this.innerHTML = `
      <div class="timeline-container">
        
        <!-- HEAD NODE -->
        <div class="timeline-node head-node">
            <div class="node-label">ACTUALIDAD</div>
            <div class="node-indicator"></div>
        </div>

        <!-- THE STACK -->
        <div class="timeline-stack">
            <div class="timeline-line"></div>
            ${items}
            <button type="button" class="node-label timeline-toggle"></button>
        </div>

        <!-- ROOT NODE -->
        <div class="timeline-node root-node">
            <div class="node-indicator"></div>
            <div class="node-label">ORÍGENES</div>
        </div>

      </div>
    `;

    this.querySelector('.timeline-toggle').addEventListener('click', () => {
        this.expanded = !this.expanded;
        this.applyExpanded();
        if (!this.expanded) this.querySelector('.timeline-toggle').scrollIntoView({ block: 'center' });
    });
    this.applyExpanded();
  }

  applyExpanded() {
    const button = this.querySelector('.timeline-toggle');
    this.classList.toggle('expanded', this.expanded);
    button.textContent = translationService.t(this.expanded ? 'show_less' : 'show_older');
    button.setAttribute('aria-expanded', this.expanded);
    // The page height changed, so scroll positions must be measured again
    if (window.ScrollTrigger) ScrollTrigger.refresh();
  }

  initAnimations() {
    // Drop animations bound to nodes from a previous render
    this.animations.forEach(animation => {
        animation.scrollTrigger?.kill();
        animation.kill();
    });
    this.animations = [];

    // GSAP integration if available
    if (window.gsap && window.ScrollTrigger) {
        const items = this.querySelectorAll('.timeline-item');
        
        items.forEach((item, i) => {
            this.animations.push(gsap.fromTo(item,
                { opacity: 0, y: 50 },
                {
                    opacity: 1, y: 0,
                    duration: 0.8,
                    ease: 'power2.out',
                    scrollTrigger: {
                        trigger: item,
                        start: 'top 85%',
                        toggleActions: 'play none none reverse'
                    }
                }
            ));
        });

        // Animate the line drawing? 
        // For now, simple fade in of the whole container is enough or per-item
    }
  }
}

customElements.define('projects-timeline', ProjectsTimeline);
