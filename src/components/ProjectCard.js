import { translationService } from '../services/TranslationService.js';

// Icons that skillicons.dev does not have
const LOCAL_ICONS = { expo: 'assets/svg/expo.svg' };

export class ProjectCard extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: 'open' });
  }

  connectedCallback() {
    this.projectData = JSON.parse(this.getAttribute('data-project'));
    this.render();
    
    // Listen for language changes
    window.addEventListener('language-changed', this.handleLanguageChange.bind(this));
    
    // Setup preview hover effect
    this.setupPreviewListeners();
  }

  disconnectedCallback() {
    window.removeEventListener('language-changed', this.handleLanguageChange.bind(this));
  }

  handleLanguageChange() {
    this.updateTexts();
  }

  updateTexts() {
    // Efficiently update only text nodes without full re-render
    const descEl = this.shadowRoot.querySelector('.project__description');
    if (descEl) descEl.innerHTML = translationService.t(this.projectData.descriptionKey);

    // Update dynamic links
    const linkBtns = this.shadowRoot.querySelectorAll('.project__links .btn span');
    linkBtns.forEach(span => {
        const key = span.parentElement.getAttribute('data-key');
        if (key) span.textContent = translationService.t(key);
    });
  }

  getTechIcons(stack) {
    return stack.map(tech => 
      `<img src="${LOCAL_ICONS[tech] || `https://skillicons.dev/icons?i=${tech}`}" alt="${tech} icon" class="stack-icon" title="${tech}" loading="lazy" width="24" height="24">`
    ).join('');
  }

  setupPreviewListeners() {
    if (!this.projectData.hasPreview || this.projectData.previewImage) return;
    
    // Disable hover preview on devices that do not support hover (e.g., touchscreens)
    if (!window.matchMedia('(hover: hover)').matches) return;

    const container = this.shadowRoot.querySelector('.project');
    const iframe = this.shadowRoot.querySelector('.preview-iframe');
    let timeoutId;

    container.addEventListener('mouseenter', () => {
      timeoutId = setTimeout(() => {
        // Use demoUrl from the first link of type 'demo' if available, or the root demoUrl property
        let previewUrl = this.projectData.demoUrl;
        
        // If demoUrl is not directly set but we have links, try to find a demo link
        if (!previewUrl && this.projectData.links) {
            const demoLink = this.projectData.links.find(l => l.type === 'demo');
            if (demoLink) previewUrl = demoLink.url;
        }

        if (previewUrl && iframe.src !== previewUrl) {
          iframe.src = previewUrl;
        }
      }, 200);
    });

    container.addEventListener('mouseleave', () => {
      clearTimeout(timeoutId);
    });
  }

  render() {
    const { title, descriptionKey, techStack, repoUrl, demoUrl, dateRange, links, previewImage } = this.projectData;
    
    // Generate Links HTML
    let linksHtml = '';
    if (links && links.length > 0) {
        linksHtml = links.map(link => {
            const iconClass = link.type === 'repo' ? 'fab fa-github' : 'fas fa-external-link-alt';
            return `
            <a href="${link.url}" target="_blank" rel="noopener noreferrer" class="btn" data-key="${link.labelKey}">
              <i class="${iconClass}"></i> <span>${translationService.t(link.labelKey)}</span>
            </a>`;
        }).join('');
    } else {
        // Fallback to legacy structure
        if (repoUrl) {
            linksHtml += `
            <a href="${repoUrl}" target="_blank" rel="noopener noreferrer" class="btn" data-key="source_code">
              <i class="fab fa-github"></i> <span>${translationService.t('source_code')}</span>
            </a>`;
        }
        if (demoUrl) {
            linksHtml += `
            <a href="${demoUrl}" target="_blank" rel="noopener noreferrer" class="btn" data-key="live_demo">
              <i class="fas fa-external-link-alt"></i> <span>${translationService.t('live_demo')}</span>
            </a>`;
        }
    }
    
    // Page styles do not reach the shadow DOM, so Font Awesome is linked here too
    const styles = `
      <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.2.1/css/all.min.css">
      <style>
        :host {
          display: block;
          height: 100%;
        }
        
        .project {
            background: var(--clr-card-bg);
            padding: 1.8rem;
            border-radius: 0;
            transition: all 0.5s cubic-bezier(0.25, 0.8, 0.25, 1);
            border: 1px solid var(--clr-border-light); /* Subtle border for definition */
            height: 100%;
            display: flex;
            flex-direction: column;
            justify-content: space-between;
            position: relative;
            overflow: hidden;
            box-shadow: var(--shadow);
        }
        
        .project:hover {
            transform: translateY(-10px);
            box-shadow: 0 25px 50px rgba(0, 0, 0, 0.15);
            border-color: var(--clr-accent);
        }

        /* Light Mode Specifics for Definition */
        :host-context(body.light) .project {
            border-color: rgba(0, 0, 0, 0.2); /* Stronger border for visibility */
            box-shadow: 0 8px 20px rgba(0, 0, 0, 0.1); /* More pronounced shadow */
            background: #ffffff; /* Ensure pure white */
        }

        :host-context(body.light) .project__description {
            text-shadow: none; /* Remove dark shadow in light mode for cleaner text */
            color: #4b5563; /* Slate 600 for readability */
        }

        :host-context(body.light) .project__date {
            background: rgba(0, 0, 0, 0.05);
            border-color: rgba(0, 0, 0, 0.1);
            color: var(--clr-heading);
        }

        /* Preview Styles */
        .project-content {
            position: relative;
            z-index: 2;
            height: 100%;
            display: flex;
            flex-direction: column;
            transition: opacity 0.4s ease;
            background: transparent; 
        }

        /* Dynamic Gradient Overlay based on Theme */
        .project::after {
            content: '';
            position: absolute;
            inset: 0;
            background: var(--clr-card-bg); 
            opacity: 0; /* Hidden by default */
            z-index: 1;
            transition: opacity 0.5s ease;
            pointer-events: none;
        }

        .project.with-preview:hover .project-content {
           /* No hacemos nada con la opacidad del contenido, lo dejamos al 100% */
        }
        
        .project.with-preview:hover::after {
            opacity: 0; /* Vuelve a 0 */
        }

        .project-preview {
            position: absolute;
            top: 0;
            left: 0;
            width: 100%;
            height: 100%;
            z-index: 0;
            opacity: 0;
            transition: opacity 0.6s ease, transform 0.6s ease;
            pointer-events: none; 
            transform: scale(1.05);
        }
        
        .project.with-preview:hover .project-preview {
            opacity: 0.1; /* Faint, so the card text stays readable */
            transform: scale(1);
        }

        .preview-iframe {
            width: 100%;
            height: 100%;
            border: none;
            object-fit: cover;
            object-position: top;
            filter: grayscale(0.3) contrast(1.1); 
            transition: filter 0.4s ease;
        }
        
        .project.with-preview:hover .preview-iframe {
            filter: grayscale(0) contrast(1);
        }

        h3 {
          margin-top: 0;
          margin-bottom: 0.5rem;
          color: var(--clr-heading);
          font-size: 1.4rem;
          font-weight: 700;
          letter-spacing: -0.02em;
        }

        .project__header {
            display: flex;
            justify-content: space-between;
            align-items: flex-start;
            margin-bottom: 0.5rem;
            flex-wrap: wrap; /* Allow wrapping for mobile */
        }

        .project__date {
            font-family: 'Consolas', 'Monaco', 'Courier New', monospace;
            font-size: 0.75rem;
            color: var(--clr-accent);
            background: rgba(0,0,0,0.2);
            padding: 2px 8px;
            border-radius: 4px;
            border: 1px solid var(--clr-border-light);
            white-space: nowrap;
            margin-left: 10px;
        }

        @media (max-width: 576px) {
            .project {
                padding: 1.5rem; 
            }

            .project__header {
                flex-direction: column;
                align-items: flex-start;
                gap: 0.5rem;
            }

            .project__date {
                margin-left: 0;
                margin-top: 0;
                font-size: 0.75rem; 
            }
            
            /* Stacked Buttons for Mobile Clarity */
            .project__links {
                display: flex;
                flex-direction: column;
                gap: 10px; /* Consistent vertical spacing */
                width: 100%;
                margin-top: 1.2rem;
            }
            
            .btn {
                width: 100%;
                justify-content: center; /* Center text/icon */
                font-size: 0.85rem; 
                padding: 0.8em 1em; /* Comfortable padding */
                min-height: 44px; /* Native touch target size */
                box-sizing: border-box; /* Ensure padding doesn't overflow width */
            }
        }
        
        .project__description {
            color: var(--clr-text-secondary);
            margin-bottom: 1.2em;
            line-height: 1.6;
            font-size: 0.95rem;
            flex-grow: 1;
            /* Text shadow for better readability on varying backgrounds */
            text-shadow: 1px 1px 2px rgba(0, 0, 0, 0.6);
        }
        
        .project__stack {
            display: flex;
            flex-wrap: wrap;
            gap: 0.6em;
            margin-bottom: 1.5em;
            padding-top: 1.2em;
            border-top: 1px solid var(--clr-border-light);
        }
        
        .stack-icon {
            width: 24px;
            height: 24px;
            transition: transform 0.2s cubic-bezier(0.34, 1.56, 0.64, 1);
            filter: grayscale(0.5);
            opacity: 0.9;
        }
        
        .stack-icon:hover {
            transform: scale(1.2);
            filter: grayscale(0);
            opacity: 1;
        }
        
        .project__links {
            display: flex;
            gap: 0.8em;
            margin-top: auto;
        }
        
        /* Laser Draw Animation for Buttons */
        @keyframes laser-draw {
            0% { background-size: 0% 1px, 1px 0%, 0% 1px, 1px 0%; }
            25% { background-size: 100% 1px, 1px 0%, 0% 1px, 1px 0%; }
            50% { background-size: 100% 1px, 1px 100%, 0% 1px, 1px 0%; }
            75% { background-size: 100% 1px, 1px 100%, 100% 1px, 1px 0%; }
            100% { background-size: 100% 1px, 1px 100%, 100% 1px, 1px 100%; }
        }

        .btn {
            text-decoration: none;
            padding: 0.3em 0.6em; /* Even smaller padding for desktop */
            color: var(--clr-text-secondary);
            font-weight: 600;
            font-family: 'Consolas', monospace;
            font-size: 0.85rem;
            display: inline-flex;
            align-items: center;
            justify-content: center;
            gap: 0.5rem;
            cursor: pointer;
            
            /* Reset Box Style */
            background: transparent;
            border: none;
            border-radius: 0;
            position: relative;
            
            /* Laser Setup */
            background-image: 
                linear-gradient(var(--clr-accent), var(--clr-accent)), 
                linear-gradient(var(--clr-accent), var(--clr-accent)), 
                linear-gradient(var(--clr-accent), var(--clr-accent)), 
                linear-gradient(var(--clr-accent), var(--clr-accent)); 
            background-repeat: no-repeat;
            background-position: top left, top right, bottom right, bottom left;
            /* Start invisible (0 size) */
            background-size: 0% 1px, 1px 0%, 0% 1px, 1px 0%;
            
            transition: color 0.3s ease;
        }
        
        .btn:hover {
            color: var(--clr-accent);
            animation: laser-draw 0.4s linear forwards;
            background-color: rgba(0, 255, 153, 0.05); /* Subtle tech fill */
        }
        
        /* Icon fix for alignment */
        .btn i {
            font-size: 1rem;
        }
      </style>
    `;

    this.shadowRoot.innerHTML = `
      ${styles}
      <article class="project with-preview">
        <div class="project-content">
          <div class="project__header">
              <h3>${title}</h3>
              <span class="project__date">${dateRange || '2024'}</span>
          </div>
          <p class="project__description">${translationService.t(descriptionKey)}</p>
          <div class="project__stack">
            ${this.getTechIcons(techStack)}
          </div>
          <div class="project__links">
            ${linksHtml}
          </div>
        </div>
        <div class="project-preview">
           ${previewImage
             ? `<img src="${previewImage}" alt="" class="preview-iframe" loading="lazy">`
             : '<iframe src="" frameborder="0" class="preview-iframe"></iframe>'}
        </div>
      </article>
    `;
  }
}

customElements.define('project-card', ProjectCard);