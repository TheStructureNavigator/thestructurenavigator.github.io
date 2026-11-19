(function () {
  var STORAGE_KEY = "tsn-language";
  var supportedLanguages = ["en", "pl"];

  var translations = {
    en: {
      switcherLabel: "Language switcher",
      home: {
        title: "Przemysław Szymoniak | TSN | TheStructureNavigator",
        meta: {
          description: "Przemysław Szymoniak — TSN / TheStructureNavigator. Personal website with portfolio, systems engineering, automation, software architecture, research, and contact information.",
          keywords: "Przemysław Szymoniak, Przemyslaw Szymoniak, TSN, TheStructureNavigator, portfolio, software engineering, automation, systems architecture, research, contact",
          ogTitle: "Przemysław Szymoniak | TSN | TheStructureNavigator",
          ogDescription: "Personal website of Przemysław Szymoniak (TSN / TheStructureNavigator) with portfolio, software engineering, automation, research, and contact information.",
          twitterTitle: "Przemysław Szymoniak | TSN | TheStructureNavigator",
          twitterDescription: "Personal website of Przemysław Szymoniak (TSN / TheStructureNavigator) with portfolio and contact information."
        },
        texts: {
          "#header .content .inner h1": "The Structure Navigator",
          "#header .content .inner p": "CRM systems, solution architecture, automation, and computer modelling of systems and processes",
          "#header nav ul li:nth-child(1) a": "About",
          "#header nav ul li:nth-child(2) a": "Portfolio",
          "#header nav ul li:nth-child(3) a": "Contact",
          "#about .major": "About",
          "#about .about-line:nth-child(1)": "Przemysław Szymoniak",
          "#about .about-line:nth-child(2)": "M.Sc. Engineer",
          "#about .about-line:nth-child(3)": "Computer Modelling of Systems and Processes",
          "#about .about-line:nth-child(4)": "Digital Architect • Systems Engineering • Automation",
          "#about .about-summary": "self-taught code assembler & problem solver",
          "#about .about-summary-secondary": "designing industrial systems, business automation platforms, data-driven applications and mathematical frameworks",
          "#about .about-right .button.small[href='#contact']": "Contact",
          "#about .about-right .button.small[href='portfolio.html']": "Dive deeper",
          "#contact .major": "Contact",
          ".contact-copy-btn span": "Copy mail",
          "#contact .contact-platform-heading": "Find me at",
          ".contact-form-hint": "Or fill the form and send me a message <span class=\"contact-form-arrow\" aria-hidden=\"true\">→</span>"
        },
        attrs: [
          { selector: "html", attr: "lang", value: "en" },
          { selector: ".language-switcher", attr: "aria-label", value: "Language switcher" },
          { selector: "meta[name='description']", attr: "content", value: "Przemysław Szymoniak — TSN / TheStructureNavigator. Personal website with portfolio, systems engineering, automation, software architecture, research, and contact information." },
          { selector: "meta[name='keywords']", attr: "content", value: "Przemysław Szymoniak, Przemyslaw Szymoniak, TSN, TheStructureNavigator, portfolio, software engineering, automation, systems architecture, research, contact" },
          { selector: "meta[property='og:title']", attr: "content", value: "Przemysław Szymoniak | TSN | TheStructureNavigator" },
          { selector: "meta[property='og:description']", attr: "content", value: "Personal website of Przemysław Szymoniak (TSN / TheStructureNavigator) with portfolio, software engineering, automation, research, and contact information." },
          { selector: "meta[name='twitter:title']", attr: "content", value: "Przemysław Szymoniak | TSN | TheStructureNavigator" },
          { selector: "meta[name='twitter:description']", attr: "content", value: "Personal website of Przemysław Szymoniak (TSN / TheStructureNavigator) with portfolio and contact information." },
          { selector: ".contact-copy-btn", attr: "aria-label", value: "Copy email address" },
          { selector: "#name", attr: "placeholder", value: "Enter your name" },
          { selector: "#email", attr: "placeholder", value: "Enter your email" },
          { selector: "#message", attr: "placeholder", value: "Enter your message" },
          { selector: "#contact .actions li:first-child input", attr: "value", value: "Send Message" },
          { selector: "#contact .actions li:last-child input", attr: "value", value: "Reset" }
        ],
        html: {
          ".contact-form-hint": "Or fill the form and send me a message <span class=\"contact-form-arrow\" aria-hidden=\"true\">→</span>"
        }
      },
      portfolio: {
        title: "TSN | TheStructureNavigator | Przemyslaw Szymoniak",
        meta: {
          description: "Portfolio of Przemyslaw Szymoniak (TSN / TheStructureNavigator): real estate website and CRM systems, integrations, knowledge center solutions, research work, and contact information.",
          keywords: "TSN, TheStructureNavigator, Przemyslaw Szymoniak, portfolio, real estate CRM, system integration, knowledge center, research",
          ogTitle: "TSN | TheStructureNavigator Portfolio",
          ogDescription: "Portfolio of Przemyslaw Szymoniak (TSN / TheStructureNavigator) with projects, integrations, research, and contact details.",
          twitterTitle: "TSN | TheStructureNavigator Portfolio",
          twitterDescription: "Projects and research portfolio of Przemyslaw Szymoniak (TSN / TheStructureNavigator)."
        },
        texts: {
          "#mainNav .core-link .core-label": "Return to Core",
          "#mainNav .navbar-nav .nav-item:nth-child(2) .nav-link": "Home",
          "#mainNav .navbar-nav .nav-item:nth-child(3) .nav-link": "Landscape",
          "#mainNav .navbar-nav .nav-item:nth-child(4) .nav-link": "Projects",
          "#mainNav .navbar-nav .nav-item:nth-child(5) .nav-link": "About",
          "#mainNav .navbar-nav .nav-item:nth-child(6) .nav-link": "Contact",
          ".ct-slick-homepage .item[data-slide-key='crm'] h1": "INVESTMENT",
          ".ct-slick-homepage .item[data-slide-key='crm'] p": "An integrated technology platform for a real estate franchise network. It connects the CRM system, websites, domestic and international listing portals, and partner agencies, automating data exchange and listing management across the ecosystem.",
          ".ct-slick-homepage .item[data-slide-key='knowledge'] h1": "KNOWLEDGE CENTER",
          ".ct-slick-homepage .item[data-slide-key='knowledge'] p": "An integrated platform of business applications for managing processes, knowledge, and company operations. Its modular architecture brings independent systems, shared services, and process automation into a single technology ecosystem.",
          ".ct-slick-homepage .item[data-slide-key='research'] h1": "ALGEBRA OF KNOWLEDGE SPACES",
          ".ct-slick-homepage .item[data-slide-key='research'] p": "An exploration of algebraic models of processes, structures, and knowledge spaces. It combines mathematics, systems theory, and computer science and applies the resulting ideas to the architecture of KnowledgeCenter.",
          ".ct-slick-homepage .item[data-slide-key='astronomy'] h1": "OBSERVATIONAL ASTRONOMY",
          ".ct-slick-homepage .item[data-slide-key='astronomy'] p": "An exploration of observational astronomy through astrophotography, image processing, and analysis of sky data. The work includes developing custom tools and investigating ways to make astrometric and photometric measurements.",
          "#services .section-title h3": "Areas of Work",
          "#services .section-title p": "Technology, data analysis, mathematics and systems development — from theory to practical applications.",
          "#services .col-md-4:nth-child(1) h2": "Software Engineering",
          "#services .col-md-4:nth-child(1) p": "Web applications, system architecture, databases and integrations.",
          "#services .col-md-4:nth-child(2) h2": "Process Analysis & Optimization",
          "#services .col-md-4:nth-child(2) p": "Data analysis, Lean, Six Sigma and process improvement.",
          "#services .col-md-4:nth-child(3) h2": "Modeling & Simulation",
          "#services .col-md-4:nth-child(3) p": "Mathematical models, simulation, optimization and numerical methods.",
          "#services .col-md-4:nth-child(4) h2": "Automation & AI",
          "#services .col-md-4:nth-child(4) p": "Process automation, artificial intelligence and decision-support systems.",
          "#services .col-md-4:nth-child(5) h2": "Observational Astronomy & Astrophotography",
          "#services .col-md-4:nth-child(5) p": "Observation planning, astrophotography, image processing and astrometry.",
          "#services .col-md-4:nth-child(6) h2": "Mathematics & Algebra",
          "#services .col-md-4:nth-child(6) p": "Mathematical structures, process algebra, graph theory and abstract models.",
          "#portfolio .section-title h3": "Journey Through My Projects",
          "#portfolio .section-title p": "This portfolio is a reflection of my journey through various projects. Each one has taught me something new and helped me grow, both in skills and understanding.",
          ".filter-button-group button:nth-child(1)": "Investment",
          ".filter-button-group button:nth-child(2)": "Knowledge Center",
          ".filter-button-group button:nth-child(3)": "Research",
          ".filter-button-group button:nth-child(4)": "Observational Astronomy",
          ".realestate-lead": "ARCHITECT OF THE TECHNOLOGY AND SOLUTIONS FOR THE INVESTMENT NIERUCHOMOŚCI NETWORK",
          ".realestate-subtitle-main": "The Customer Relationship Management (CRM) system and website are actively used by the INVESTMENT Nieruchomości office, now expanding into a franchise network.",
          ".realestate-subtitle-secondary": "The integration layer connects website and CRM operations with partner offices abroad and key listing platforms in Poland.",
          ".realestate-intro-right .realestate-subtitle": "Website is available at:",
          ".integration-group:nth-child(1) .integration-title": "International partner offices integration",
          ".integration-group:nth-child(1) .integration-note": "Data sync with partner agencies in Spain, Dubai and other foreign markets.",
          ".integration-group:nth-child(2) .integration-title": "Polish real estate portals integration",
          ".integration-group:nth-child(2) .integration-note": "Automated publication and updates for major listing portals in Poland.",
          ".research-item:nth-child(1) .research-item-text": "A research study on algebraic knowledge-space structures within ontology design. The paper develops a structural perspective for organizing and transforming knowledge relations in formal semantic systems.",
          ".research-item:nth-child(1) .research-open-btn": "Open in new page",
          ".research-item:nth-child(1) .research-images-title": "Knowledge Space Manifestations",
          ".research-images-grid a:nth-child(1) .research-image-caption": "Knowledge Center application view presenting a practical implementation of structured knowledge spaces.",
          ".research-images-grid a:nth-child(2) .research-image-caption": "Hierarchical map of operational knowledge domains, where each area maintains its own structured information space and document context.",
          ".research-images-grid a:nth-child(3) .research-image-caption": "Focused domain view combining current operational knowledge with historical domain context for continuity and traceability.",
          ".research-images-grid a:nth-child(4) .research-image-caption": "Large-scale view of a network drive structure with more than 800,000 files and folders, interpreted as a knowledge space built from organizational artifacts.",
          ".research-images-grid a:nth-child(5) .research-image-caption": "A sectional slice of the same space limited to folders only, revealing the hierarchical ontology that organizes the structure.",
          ".research-images-grid a:nth-child(6) .research-image-caption": "A slice of empty folders, highlighting areas where no immersion into the ontology has yet been applied.",
          ".research-images-grid a:nth-child(7) .research-image-caption": "A fragment of the space organized by file and folder age, exposing temporal patterns related to knowledge activity and aging.",
          ".research-images-grid a:nth-child(8) .research-image-caption": "A sectional view of the space for the searched phrase QS (Quality Control), exposing the domain structure selected through the classification context.",
          ".research-item:nth-child(2) .research-item-text": "A conceptual and formal exploration of process representation through algebraic structures. This work focuses on building a consistent symbolic language for modeling process states, transitions and dependencies in complex systems.",
          ".research-item:nth-child(2) .research-open-btn": "Open in new page",
          ".knowledge-tab-title": "Knowledge Center",
          ".knowledge-tab-text": "KnowledgeCenter is a modular platform for operational data and business processes. It consolidates information from production, quality, logistics, maintenance, and HR into a single source of truth, enabling faster decisions, transparent management, and repeatable continuous improvement.",
          ".knowledge-tab-two-col:nth-of-type(1) .knowledge-tab-col:nth-child(1) .knowledge-tab-subtitle": "Operational Objectives",
          ".knowledge-tab-list li:nth-child(1)": "Create one place for collecting, structuring, and sharing operational knowledge.",
          ".knowledge-tab-list li:nth-child(2)": "Replace scattered files and local tools with consistent digital workflows.",
          ".knowledge-tab-list li:nth-child(3)": "Enable role-based visibility and control across the organization.",
          ".knowledge-tab-list li:nth-child(4)": "Shorten the path from data to insight to action.",
          ".knowledge-tab-list li:nth-child(5)": "Integrate Syncos and SAP data with additional operational processes for a fuller business picture.",
          ".knowledge-tab-two-col:nth-of-type(1) .knowledge-tab-col:nth-child(2) .knowledge-tab-subtitle": "Design Philosophy",
          ".knowledge-tab-two-col .knowledge-tab-col:nth-child(2) .knowledge-tab-text": "In KnowledgeCenter, the starting point is people and their everyday work. The tools are designed to adapt to users, not force extra tasks. Each module is built to reduce repetitive manual activities, support decision-making, remove barriers, and provide quick access to the right information. As a result, KnowledgeCenter works as a practical assistant embedded in real processes and supporting a culture of continuous improvement.",
          ".knowledge-tab-two-col:nth-of-type(3) .knowledge-tab-col:nth-child(1) .knowledge-tab-subtitle": "Added Value",
          ".knowledge-tab-two-col:nth-of-type(3) .knowledge-tab-col:nth-child(1) .knowledge-tab-text": "KnowledgeCenter is more than a set of digital tools. By combining Lean and Six Sigma principles with modern software solutions, it introduces a new operating standard for managing knowledge and processes.",
          ".knowledge-tab-two-col:nth-of-type(3) .knowledge-tab-col:nth-child(2) .knowledge-tab-subtitle": "Innovation",
          ".knowledge-tab-two-col:nth-of-type(3) .knowledge-tab-col:nth-child(2) .knowledge-tab-text": "KnowledgeCenter combines process automation, data integration, and in-house tool development in a unified environment that evolves with the organization’s needs.",
          ".knowledge-integration-title": "Operational Integrations",
          ".knowledge-integration-note": "KnowledgeCenter connects with key operational environments and data sources used in day-to-day process execution.",
          ".knowledge-tab > .knowledge-tab-text:last-of-type": "<strong>KnowledgeCenter already reduces more than 3,000 labor hours per year compared with previous process execution, by improving and accelerating the same operational workflows.</strong> <strong>Estimated based on process time reductions across implemented workflows.</strong> <strong>Beyond shortening the duration of real operational processes, it also enables new activities that were previously too time-consuming and practically impossible to execute consistently.</strong> <strong>It provides immediate access to actionable knowledge across multiple topics, where obtaining the same visibility before was time-intensive and often practically unfeasible.</strong> <strong>It is a working organizational asset that continues to deliver savings and value even when I am not present.</strong>",
          ".astronomy-tab-title": "Observational Astronomy & Astrophotography",
          ".astronomy-tab-text-primary": "This area combines observational astronomy, astrophotography, and astronomical data analysis. It covers observation planning based on object positions and sky conditions, acquisition setup, image capture, and subsequent processing and analysis.",
          ".astronomy-tab-text-secondary": "An important part of this work is the use of computational methods and the development of custom tools supporting the entire observational workflow from target selection and visibility analysis to session planning, data acquisition, organization, and processing.",
          ".astronomy-tab-note": "This area develops alongside hands-on observations, bringing together astronomy, mathematics, data analysis, and software engineering. The next step is to explore how to use our own observations for astrometric and photometric measurements.",
          ".hero-project-link": "View project",
          "#knowledge-tab .knowledge-savings-amount": "3,000+",
          "#knowledge-tab .knowledge-savings-unit": "labor hours per year",
          "#knowledge-tab .knowledge-savings-caption": "Estimated savings in operational processes covered by deployed KnowledgeCenter solutions."
        },
        attrs: [
          { selector: "html", attr: "lang", value: "en" },
          { selector: ".language-switcher", attr: "aria-label", value: "Language switcher" },
          { selector: "meta[name='description']", attr: "content", value: "Portfolio of Przemyslaw Szymoniak (TSN / TheStructureNavigator): real estate website and CRM systems, integrations, knowledge center solutions, research work, and contact information." },
          { selector: "meta[name='keywords']", attr: "content", value: "TSN, TheStructureNavigator, Przemyslaw Szymoniak, portfolio, real estate CRM, system integration, knowledge center, research" },
          { selector: "meta[property='og:title']", attr: "content", value: "TSN | TheStructureNavigator Portfolio" },
          { selector: "meta[property='og:description']", attr: "content", value: "Portfolio of Przemyslaw Szymoniak (TSN / TheStructureNavigator) with projects, integrations, research, and contact details." },
          { selector: "meta[name='twitter:title']", attr: "content", value: "TSN | TheStructureNavigator Portfolio" },
          { selector: "meta[name='twitter:description']", attr: "content", value: "Projects and research portfolio of Przemyslaw Szymoniak (TSN / TheStructureNavigator)." },
          { selector: "#mainNav .core-link", attr: "title", value: "Return to Core" },
          { selector: ".navbar-toggler", attr: "aria-label", value: "Toggle navigation" },
          { selector: ".research-item:nth-child(1) .research-lang-flag", attr: "data-tooltip", value: "Document available only in Polish language" },
          { selector: ".research-item:nth-child(1) .research-lang-flag", attr: "aria-label", value: "Document available only in Polish language" },
          { selector: ".research-item:nth-child(2) .research-lang-flag", attr: "data-tooltip", value: "Document available only in Polish language" },
          { selector: ".research-item:nth-child(2) .research-lang-flag", attr: "aria-label", value: "Document available only in Polish language" },
          { selector: ".research-item:nth-child(1) iframe", attr: "title", value: "Algebra przestrzeni wiedzy w ontologii PDF" },
          { selector: ".research-item:nth-child(2) iframe", attr: "title", value: "Algebraic Approach to Process Representation PDF" },
          { selector: ".research-images-grid a:nth-child(1)", attr: "data-caption", value: "Knowledge Center application view presenting a practical implementation of structured knowledge spaces." },
          { selector: ".research-images-grid a:nth-child(1)", attr: "aria-label", value: "Open figure 1 in full view" },
          { selector: ".research-images-grid a:nth-child(2)", attr: "data-caption", value: "Hierarchical map of operational knowledge domains, where each area maintains its own structured information space and document context." },
          { selector: ".research-images-grid a:nth-child(2)", attr: "aria-label", value: "Open figure 2 in full view" },
          { selector: ".research-images-grid a:nth-child(3)", attr: "data-caption", value: "Focused domain view combining current operational knowledge with historical domain context for continuity and traceability." },
          { selector: ".research-images-grid a:nth-child(3)", attr: "aria-label", value: "Open figure 3 in full view" },
          { selector: ".research-images-grid a:nth-child(4)", attr: "data-caption", value: "Large-scale view of a network drive structure with more than 800,000 files and folders, interpreted as a knowledge space built from organizational artifacts." },
          { selector: ".research-images-grid a:nth-child(4)", attr: "aria-label", value: "Open figure 4 in full view" },
          { selector: ".research-images-grid a:nth-child(5)", attr: "data-caption", value: "A sectional slice of the same space limited to folders only, revealing the hierarchical ontology that organizes the structure." },
          { selector: ".research-images-grid a:nth-child(5)", attr: "aria-label", value: "Open figure 5 in full view" },
          { selector: ".research-images-grid a:nth-child(6)", attr: "data-caption", value: "A slice of empty folders, highlighting areas where no immersion into the ontology has yet been applied." },
          { selector: ".research-images-grid a:nth-child(6)", attr: "aria-label", value: "Open figure 6 in full view" },
          { selector: ".research-images-grid a:nth-child(7)", attr: "data-caption", value: "A fragment of the space organized by file and folder age, exposing temporal patterns related to knowledge activity and aging." },
          { selector: ".research-images-grid a:nth-child(7)", attr: "aria-label", value: "Open figure 7 in full view" },
          { selector: ".research-images-grid a:nth-child(8)", attr: "data-caption", value: "A sectional view of the space for the searched phrase QS (Quality Control), exposing the domain structure selected through the classification context." },
          { selector: ".research-images-grid a:nth-child(8)", attr: "aria-label", value: "Open figure 8 in full view" },
          { selector: ".knowledge-tab-image-wrap a:nth-child(1)", attr: "data-caption", value: "Knowledge Center application view presenting a practical implementation of structured knowledge spaces." },
          { selector: ".knowledge-tab-image-wrap a:nth-child(1)", attr: "aria-label", value: "Open KnowledgeCenter overview in full view" },
          { selector: ".knowledge-tab-image-wrap a:nth-child(2)", attr: "data-caption", value: "Hierarchical map of operational knowledge domains, where each area maintains its own structured information space and document context." },
          { selector: ".knowledge-tab-image-wrap a:nth-child(2)", attr: "aria-label", value: "Open KnowledgeCenter detailed view in full view" }
        ],
        html: {
          ".knowledge-tab > .knowledge-tab-text:last-of-type": "<strong>KnowledgeCenter already reduces more than 3,000 labor hours per year compared with previous process execution, by improving and accelerating the same operational workflows.</strong> <strong>Estimated based on process time reductions across implemented workflows.</strong> <strong>Beyond shortening the duration of real operational processes, it also enables new activities that were previously too time-consuming and practically impossible to execute consistently.</strong> <strong>It provides immediate access to actionable knowledge across multiple topics, where obtaining the same visibility before was time-intensive and often practically unfeasible.</strong> <strong>It is a working organizational asset that continues to deliver savings and value even when I am not present.</strong>"
        }
      }
    },
    pl: {
      switcherLabel: "Przełącznik języka",
      home: {
        title: "Przemysław Szymoniak | TSN | TheStructureNavigator",
        meta: {
          description: "Przemysław Szymoniak — TSN / TheStructureNavigator. Strona osobista z portfolio, inżynierią systemów, automatyzacją, architekturą oprogramowania, badaniami i danymi kontaktowymi.",
          keywords: "Przemysław Szymoniak, Przemyslaw Szymoniak, TSN, TheStructureNavigator, portfolio, inżynieria oprogramowania, automatyzacja, architektura systemów, badania, kontakt",
          ogTitle: "Przemysław Szymoniak | TSN | TheStructureNavigator",
          ogDescription: "Strona osobista Przemysława Szymoniaka (TSN / TheStructureNavigator) z portfolio, inżynierią oprogramowania, automatyzacją, badaniami i kontaktem.",
          twitterTitle: "Przemysław Szymoniak | TSN | TheStructureNavigator",
          twitterDescription: "Strona osobista Przemysława Szymoniaka (TSN / TheStructureNavigator) z portfolio i kontaktem."
        },
        texts: {
          "#header .content .inner h1": "The Structure Navigator",
          "#header .content .inner p": "Systemy CRM, architektura rozwiązań, automatyzacja i modelowanie komputerowe układów oraz procesów",
          "#header nav ul li:nth-child(1) a": "O mnie",
          "#header nav ul li:nth-child(2) a": "Portfolio",
          "#header nav ul li:nth-child(3) a": "Kontakt",
          "#about .major": "O mnie",
          "#about .about-line:nth-child(1)": "Przemysław Szymoniak",
          "#about .about-line:nth-child(2)": "mgr inż.",
          "#about .about-line:nth-child(3)": "Modelowanie komputerowe układów i procesów",
          "#about .about-line:nth-child(4)": "Architektura cyfrowa • Inżynieria systemów • Automatyzacja",
          "#about .about-summary": "łączę myślenie systemowe, technologię i praktyczne rozwiązywanie problemów",
          "#about .about-summary-secondary": "projektuję rozwiązania dla procesów przemysłowych i biznesowych — od aplikacji i automatyzacji po struktury danych i modele wspierające decyzje",
          "#about .about-right .button.small[href='#contact']": "Kontakt",
          "#about .about-right .button.small[href='portfolio.html']": "Zobacz portfolio",
          "#contact .major": "Kontakt",
          ".contact-copy-btn span": "Kopiuj mail",
          "#contact .contact-platform-heading": "Znajdziesz mnie na",
          ".contact-form-hint": "Lub napisz do mnie przez formularz <span class=\"contact-form-arrow\" aria-hidden=\"true\">→</span>"
        },
        attrs: [
          { selector: "html", attr: "lang", value: "pl" },
          { selector: ".language-switcher", attr: "aria-label", value: "Przełącznik języka" },
          { selector: "meta[name='description']", attr: "content", value: "Przemysław Szymoniak — TSN / TheStructureNavigator. Strona osobista z portfolio, inżynierią systemów, automatyzacją, architekturą oprogramowania, badaniami i danymi kontaktowymi." },
          { selector: "meta[name='keywords']", attr: "content", value: "Przemysław Szymoniak, Przemyslaw Szymoniak, TSN, TheStructureNavigator, portfolio, inżynieria oprogramowania, automatyzacja, architektura systemów, badania, kontakt" },
          { selector: "meta[property='og:title']", attr: "content", value: "Przemysław Szymoniak | TSN | TheStructureNavigator" },
          { selector: "meta[property='og:description']", attr: "content", value: "Strona osobista Przemysława Szymoniaka (TSN / TheStructureNavigator) z portfolio, inżynierią oprogramowania, automatyzacją, badaniami i kontaktem." },
          { selector: "meta[name='twitter:title']", attr: "content", value: "Przemysław Szymoniak | TSN | TheStructureNavigator" },
          { selector: "meta[name='twitter:description']", attr: "content", value: "Strona osobista Przemysława Szymoniaka (TSN / TheStructureNavigator) z portfolio i kontaktem." },
          { selector: ".contact-copy-btn", attr: "aria-label", value: "Skopiuj adres e-mail" },
          { selector: "#name", attr: "placeholder", value: "Wpisz swoje imię" },
          { selector: "#email", attr: "placeholder", value: "Wpisz swój e-mail" },
          { selector: "#message", attr: "placeholder", value: "Wpisz swoją wiadomość" },
          { selector: "#contact .actions li:first-child input", attr: "value", value: "Wyślij wiadomość" },
          { selector: "#contact .actions li:last-child input", attr: "value", value: "Wyczyść" }
        ],
        html: {
          ".contact-form-hint": "Lub napisz do mnie przez formularz <span class=\"contact-form-arrow\" aria-hidden=\"true\">→</span>"
        }
      },
      portfolio: {
        title: "TSN | TheStructureNavigator | Przemysław Szymoniak",
        meta: {
          description: "Portfolio Przemysława Szymoniaka (TSN / TheStructureNavigator): systemy CRM i platformy webowe dla nieruchomości, integracje, KnowledgeCenter, projekty badawcze i kontakt.",
          keywords: "TSN, TheStructureNavigator, Przemysław Szymoniak, portfolio, CRM nieruchomości, integracje systemów, knowledge center, badania",
          ogTitle: "TSN | TheStructureNavigator Portfolio",
          ogDescription: "Portfolio Przemysława Szymoniaka (TSN / TheStructureNavigator) z projektami, integracjami, obszarem badawczym i kontaktem.",
          twitterTitle: "TSN | TheStructureNavigator Portfolio",
          twitterDescription: "Portfolio projektów i badań Przemysława Szymoniaka (TSN / TheStructureNavigator)."
        },
        texts: {
          "#mainNav .core-link .core-label": "Powrót do strony głównej",
          "#mainNav .navbar-nav .nav-item:nth-child(2) .nav-link": "Start",
          "#mainNav .navbar-nav .nav-item:nth-child(3) .nav-link": "Obszary",
          "#mainNav .navbar-nav .nav-item:nth-child(4) .nav-link": "Projekty",
          "#mainNav .navbar-nav .nav-item:nth-child(5) .nav-link": "O mnie",
          "#mainNav .navbar-nav .nav-item:nth-child(6) .nav-link": "Kontakt",
          ".ct-slick-homepage .item[data-slide-key='crm'] h1": "INVESTMENT",
          ".ct-slick-homepage .item[data-slide-key='crm'] p": "Zintegrowana platforma technologiczna dla sieci franczyzowej biur nieruchomości. Łączy system CRM, strony internetowe, krajowe i zagraniczne portale ogłoszeniowe oraz partnerskie biura nieruchomości, automatyzując wymianę danych i zarządzanie ofertami w całym ekosystemie.",
          ".ct-slick-homepage .item[data-slide-key='knowledge'] h1": "CENTRUM WIEDZY",
          ".ct-slick-homepage .item[data-slide-key='knowledge'] p": "Zintegrowana platforma aplikacji biznesowych wspierająca zarządzanie procesami, wiedzą i operacjami przedsiębiorstwa. Modułowa architektura łączy niezależne systemy, centralne usługi i automatyzację procesów w jeden spójny ekosystem technologiczny.",
          ".ct-slick-homepage .item[data-slide-key='research'] h1": "ALGEBRA PRZESTRZENI WIEDZY",
          ".ct-slick-homepage .item[data-slide-key='research'] p": "Eksploracja algebraicznego modelowania procesów, struktur i przestrzeni wiedzy. Łączenie matematyki, teorii systemów i informatyki z praktycznym zastosowaniem rozwijanych koncepcji w architekturze KnowledgeCenter.",
          ".ct-slick-homepage .item[data-slide-key='astronomy'] h1": "ASTRONOMIA OBSERWACYJNA",
          ".ct-slick-homepage .item[data-slide-key='astronomy'] p": "Eksploracja astronomii obserwacyjnej poprzez astrofotografię, przetwarzanie obrazów i analizę danych nieba. Rozwijanie własnych narzędzi oraz poszukiwanie możliwości prowadzenia pomiarów astrometrycznych i fotometrycznych.",
          "#services .section-title h3": "Obszary działalności",
          "#services .section-title p": "Technologia, analiza danych, matematyka i rozwój systemów — od teorii po praktyczne zastosowania.",
          "#services .col-md-4:nth-child(1) h2": "Inżynieria oprogramowania",
          "#services .col-md-4:nth-child(1) p": "Aplikacje webowe, architektura systemów, bazy danych i integracje.",
          "#services .col-md-4:nth-child(2) h2": "Analiza i optymalizacja procesów",
          "#services .col-md-4:nth-child(2) p": "Analiza danych, Lean, Six Sigma i doskonalenie procesów.",
          "#services .col-md-4:nth-child(3) h2": "Modelowanie i symulacje",
          "#services .col-md-4:nth-child(3) p": "Modele matematyczne, symulacje, optymalizacja i metody numeryczne.",
          "#services .col-md-4:nth-child(4) h2": "Automatyzacja i AI",
          "#services .col-md-4:nth-child(4) p": "Automatyzacja procesów, sztuczna inteligencja i systemy wspomagania decyzji.",
          "#services .col-md-4:nth-child(5) h2": "Astronomia obserwacyjna i astrofotografia",
          "#services .col-md-4:nth-child(5) p": "Planowanie obserwacji, astrofotografia, obróbka obrazów i astrometria.",
          "#services .col-md-4:nth-child(6) h2": "Matematyka i algebra",
          "#services .col-md-4:nth-child(6) p": "Struktury matematyczne, algebra procesów, teoria grafów i modele abstrakcyjne.",
          "#portfolio .section-title h3": "Wybrane projekty i obszary pracy",
          "#portfolio .section-title p": "Projekty i kierunki łączące architekturę systemów, automatyzację, integracje oraz własny obszar badawczy.",
          ".filter-button-group button:nth-child(1)": "Investment",
          ".filter-button-group button:nth-child(2)": "Centrum Wiedzy",
          ".filter-button-group button:nth-child(3)": "Badania",
          ".filter-button-group button:nth-child(4)": "Astronomia obserwacyjna",
          ".realestate-lead": "AUTOR ARCHITEKTURY I ROZWIĄZAŃ TECHNOLOGICZNYCH DLA SIECI INVESTMENT NIERUCHOMOŚCI",
          ".realestate-subtitle-main": "System CRM i platforma webowa są aktywnie wykorzystywane przez INVESTMENT Nieruchomości — organizację rozwijającą się dziś w kierunku sieci franczyzowej.",
          ".realestate-subtitle-secondary": "Warstwa integracyjna łączy stronę i CRM z zagranicznymi partnerami oraz najważniejszymi portalami ogłoszeniowymi w Polsce.",
          ".realestate-intro-right .realestate-subtitle": "Strona dostępna pod adresem:",
          ".integration-group:nth-child(1) .integration-title": "Integracja z zagranicznymi biurami partnerskimi",
          ".integration-group:nth-child(1) .integration-note": "Synchronizacja danych z biurami partnerskimi w Hiszpanii, Dubaju i innych rynkach zagranicznych.",
          ".integration-group:nth-child(2) .integration-title": "Integracja z polskimi portalami nieruchomości",
          ".integration-group:nth-child(2) .integration-note": "Automatyczna publikacja ofert i aktualizacji na najważniejszych portalach ogłoszeniowych w Polsce.",
          ".research-item:nth-child(1) .research-item-text": "Praca badawcza poświęcona algebraicznym strukturom przestrzeni wiedzy w projektowaniu ontologii. Opracowanie rozwija perspektywę strukturalną służącą porządkowaniu i przekształcaniu relacji wiedzy w formalnych systemach semantycznych.",
          ".research-item:nth-child(1) .research-open-btn": "Otwórz w nowej karcie",
          ".research-item:nth-child(1) .research-images-title": "Manifestacje przestrzeni wiedzy",
          ".research-images-grid a:nth-child(1) .research-image-caption": "Widok aplikacji Knowledge Center pokazujący praktyczne zastosowanie uporządkowanych przestrzeni wiedzy.",
          ".research-images-grid a:nth-child(2) .research-image-caption": "Hierarchiczna mapa domen operacyjnych, w której każdy obszar utrzymuje własną przestrzeń informacji i kontekst dokumentów.",
          ".research-images-grid a:nth-child(3) .research-image-caption": "Widok wybranej domeny łączący bieżącą wiedzę operacyjną z historycznym kontekstem dla zachowania ciągłości i identyfikowalności.",
          ".research-images-grid a:nth-child(4) .research-image-caption": "Wielkoskalowy widok struktury dysku sieciowego z ponad 800 000 plików i folderów, interpretowanego jako przestrzeń wiedzy zbudowana z artefaktów organizacyjnych.",
          ".research-images-grid a:nth-child(5) .research-image-caption": "Przekrój tej samej przestrzeni ograniczony do samych folderów, odsłaniający hierarchiczną ontologię porządkującą strukturę.",
          ".research-images-grid a:nth-child(6) .research-image-caption": "Fragment pustych folderów pokazujący obszary, w których nie nastąpiło jeszcze rzeczywiste zanurzenie w ontologii.",
          ".research-images-grid a:nth-child(7) .research-image-caption": "Fragment przestrzeni uporządkowany według wieku plików i folderów, pokazujący wzorce czasowe związane z aktywnością i starzeniem się wiedzy.",
          ".research-images-grid a:nth-child(8) .research-image-caption": "Przekrojowy widok przestrzeni dla wyszukiwanej frazy QS (Quality Control), odsłaniający strukturę domeny wybraną przez kontekst klasyfikacji.",
          ".research-item:nth-child(2) .research-item-text": "Koncepcyjne i formalne ujęcie reprezentacji procesów poprzez struktury algebraiczne. Praca skupia się na budowie spójnego języka symbolicznego do modelowania stanów, przejść i zależności w złożonych systemach.",
          ".research-item:nth-child(2) .research-open-btn": "Otwórz w nowej karcie",
          ".knowledge-tab-title": "Centrum Wiedzy",
          ".knowledge-tab-text": "KnowledgeCenter to modułowa platforma wspierająca dane operacyjne i procesy biznesowe. Łączy informacje z produkcji, jakości, logistyki, utrzymania ruchu i HR w jednym źródle wiedzy, ułatwiając szybsze decyzje, większą przejrzystość i konsekwentne doskonalenie organizacji.",
          ".knowledge-tab-two-col:nth-of-type(1) .knowledge-tab-col:nth-child(1) .knowledge-tab-subtitle": "Cele operacyjne",
          ".knowledge-tab-list li:nth-child(1)": "Stworzyć jedno miejsce do gromadzenia, porządkowania i udostępniania wiedzy operacyjnej.",
          ".knowledge-tab-list li:nth-child(2)": "Zastąpić rozproszone pliki i lokalne narzędzia spójnymi przepływami cyfrowymi.",
          ".knowledge-tab-list li:nth-child(3)": "Umożliwić widoczność i kontrolę opartą o role w całej organizacji.",
          ".knowledge-tab-list li:nth-child(4)": "Skrócić drogę od danych do wniosku i działania.",
          ".knowledge-tab-list li:nth-child(5)": "Zintegrować dane z Syncos i SAP z dodatkowymi procesami operacyjnymi, aby uzyskać pełniejszy obraz biznesu.",
          ".knowledge-tab-two-col:nth-of-type(1) .knowledge-tab-col:nth-child(2) .knowledge-tab-subtitle": "Filozofia projektowania",
          ".knowledge-tab-two-col .knowledge-tab-col:nth-child(2) .knowledge-tab-text": "W KnowledgeCenter punktem wyjścia są ludzie i ich codzienna praca. Narzędzia mają dopasowywać się do użytkowników, a nie dokładać im zbędnych obowiązków. Każdy moduł powstaje po to, by ograniczać pracę ręczną, wspierać decyzje, usuwać bariery i zapewniać szybki dostęp do właściwych informacji. Dzięki temu KnowledgeCenter działa jak praktyczny asystent osadzony w realnych procesach.",
          ".knowledge-tab-two-col:nth-of-type(3) .knowledge-tab-col:nth-child(1) .knowledge-tab-subtitle": "Wartość dodana",
          ".knowledge-tab-two-col:nth-of-type(3) .knowledge-tab-col:nth-child(1) .knowledge-tab-text": "KnowledgeCenter to coś więcej niż zestaw cyfrowych narzędzi. Łączy zasady Lean i Six Sigma z nowoczesnymi rozwiązaniami software’owymi, tworząc nowy standard zarządzania wiedzą i procesami.",
          ".knowledge-tab-two-col:nth-of-type(3) .knowledge-tab-col:nth-child(2) .knowledge-tab-subtitle": "Innowacja",
          ".knowledge-tab-two-col:nth-of-type(3) .knowledge-tab-col:nth-child(2) .knowledge-tab-text": "KnowledgeCenter łączy automatyzację procesów, integrację danych i rozwój własnych narzędzi w spójne środowisko, które ewoluuje wraz z potrzebami organizacji.",
          ".knowledge-integration-title": "Integracje operacyjne",
          ".knowledge-integration-note": "KnowledgeCenter łączy się z kluczowymi środowiskami operacyjnymi i źródłami danych wykorzystywanymi w codziennej realizacji procesów.",
          ".knowledge-tab > .knowledge-tab-text:last-of-type": "<strong>KnowledgeCenter już dziś uwalnia ponad 3 000 roboczogodzin rocznie w porównaniu z wcześniejszym sposobem realizacji tych samych procesów operacyjnych.</strong> <strong>Szacunek opiera się na skróceniu czasu realizacji procesów w rozwiązaniach, które zostały już wdrożone.</strong> <strong>Poza skróceniem czasu realizacji bieżących działań umożliwia także zadania, które wcześniej były zbyt czasochłonne, by wykonywać je regularnie i konsekwentnie.</strong> <strong>Daje natychmiastowy dostęp do użytecznej wiedzy w wielu obszarach, gdzie wcześniej uzyskanie podobnej widoczności wymagało dużego nakładu czasu i było znacznie trudniejsze.</strong> <strong>To działający zasób organizacyjny, który generuje wartość i oszczędności także wtedy, gdy nie ma mnie na miejscu.</strong>",
          ".astronomy-tab-title": "Astronomia Obserwacyjna i Astrofotografia",
          ".astronomy-tab-text-primary": "Obszar łączący astronomię obserwacyjną, astrofotografię oraz analizę danych astronomicznych. Obejmuje planowanie obserwacji na podstawie położenia obiektów i warunków nieba, dobór parametrów akwizycji, rejestrację materiału oraz jego późniejsze przetwarzanie i analizę.",
          ".astronomy-tab-text-secondary": "Istotną częścią tego kierunku jest wykorzystanie metod obliczeniowych i tworzenie własnych narzędzi wspierających cały proces obserwacyjny od wyboru obiektu i określenia jego widoczności, przez przygotowanie sesji, aż po organizację i analizę zebranego materiału.",
          ".astronomy-tab-note": "Obszar rozwija się równolegle z praktycznymi obserwacjami, łącząc astronomię, matematykę, analizę danych i inżynierię oprogramowania. Kolejnym kierunkiem eksploracji jest wykorzystanie własnych obserwacji do pomiarów astrometrycznych i fotometrycznych.",
          ".hero-project-link": "Zobacz projekt",
          "#knowledge-tab .knowledge-savings-amount": "3 000+",
          "#knowledge-tab .knowledge-savings-unit": "roboczogodzin rocznie",
          "#knowledge-tab .knowledge-savings-caption": "Szacowana oszczędność w procesach operacyjnych objętych wdrożonymi rozwiązaniami KnowledgeCenter."
        },
        attrs: [
          { selector: "html", attr: "lang", value: "pl" },
          { selector: ".language-switcher", attr: "aria-label", value: "Przełącznik języka" },
          { selector: "meta[name='description']", attr: "content", value: "Portfolio Przemysława Szymoniaka (TSN / TheStructureNavigator): systemy CRM i platformy webowe dla nieruchomości, integracje, KnowledgeCenter, projekty badawcze i kontakt." },
          { selector: "meta[name='keywords']", attr: "content", value: "TSN, TheStructureNavigator, Przemysław Szymoniak, portfolio, CRM nieruchomości, integracje systemów, knowledge center, badania" },
          { selector: "meta[property='og:title']", attr: "content", value: "TSN | TheStructureNavigator Portfolio" },
          { selector: "meta[property='og:description']", attr: "content", value: "Portfolio Przemysława Szymoniaka (TSN / TheStructureNavigator) z projektami, integracjami, obszarem badawczym i kontaktem." },
          { selector: "meta[name='twitter:title']", attr: "content", value: "TSN | TheStructureNavigator Portfolio" },
          { selector: "meta[name='twitter:description']", attr: "content", value: "Portfolio projektów i badań Przemysława Szymoniaka (TSN / TheStructureNavigator)." },
          { selector: "#mainNav .core-link", attr: "title", value: "Powrót do strony głównej" },
          { selector: ".navbar-toggler", attr: "aria-label", value: "Przełącz nawigację" },
          { selector: ".research-item:nth-child(1) .research-lang-flag", attr: "data-tooltip", value: "Dokument dostępny tylko w języku polskim" },
          { selector: ".research-item:nth-child(1) .research-lang-flag", attr: "aria-label", value: "Dokument dostępny tylko w języku polskim" },
          { selector: ".research-item:nth-child(2) .research-lang-flag", attr: "data-tooltip", value: "Dokument dostępny tylko w języku polskim" },
          { selector: ".research-item:nth-child(2) .research-lang-flag", attr: "aria-label", value: "Dokument dostępny tylko w języku polskim" },
          { selector: ".research-item:nth-child(1) iframe", attr: "title", value: "PDF Algebra przestrzeni wiedzy w ontologii" },
          { selector: ".research-item:nth-child(2) iframe", attr: "title", value: "PDF Algebraic Approach to Process Representation" },
          { selector: ".research-images-grid a:nth-child(1)", attr: "data-caption", value: "Widok aplikacji Knowledge Center prezentujący praktyczne zastosowanie uporządkowanych przestrzeni wiedzy." },
          { selector: ".research-images-grid a:nth-child(1)", attr: "aria-label", value: "Otwórz ilustrację 1 w pełnym widoku" },
          { selector: ".research-images-grid a:nth-child(2)", attr: "data-caption", value: "Hierarchiczna mapa operacyjnych domen wiedzy, w której każdy obszar utrzymuje własną uporządkowaną przestrzeń informacji i kontekst dokumentów." },
          { selector: ".research-images-grid a:nth-child(2)", attr: "aria-label", value: "Otwórz ilustrację 2 w pełnym widoku" },
          { selector: ".research-images-grid a:nth-child(3)", attr: "data-caption", value: "Zbliżenie na domenę łączące bieżącą wiedzę operacyjną z historycznym kontekstem dla ciągłości i identyfikowalności." },
          { selector: ".research-images-grid a:nth-child(3)", attr: "aria-label", value: "Otwórz ilustrację 3 w pełnym widoku" },
          { selector: ".research-images-grid a:nth-child(4)", attr: "data-caption", value: "Wielkoskalowy widok struktury dysku sieciowego z ponad 800 000 plików i folderów, interpretowanego jako przestrzeń wiedzy zbudowana z artefaktów organizacyjnych." },
          { selector: ".research-images-grid a:nth-child(4)", attr: "aria-label", value: "Otwórz ilustrację 4 w pełnym widoku" },
          { selector: ".research-images-grid a:nth-child(5)", attr: "data-caption", value: "Przekrój tej samej przestrzeni ograniczony tylko do folderów, odsłaniający hierarchiczną ontologię porządkującą strukturę." },
          { selector: ".research-images-grid a:nth-child(5)", attr: "aria-label", value: "Otwórz ilustrację 5 w pełnym widoku" },
          { selector: ".research-images-grid a:nth-child(6)", attr: "data-caption", value: "Fragment pustych folderów pokazujący obszary, w których nie zastosowano jeszcze zanurzenia w ontologii." },
          { selector: ".research-images-grid a:nth-child(6)", attr: "aria-label", value: "Otwórz ilustrację 6 w pełnym widoku" },
          { selector: ".research-images-grid a:nth-child(7)", attr: "data-caption", value: "Fragment przestrzeni uporządkowany według wieku plików i folderów, pokazujący wzorce czasowe związane z aktywnością i starzeniem się wiedzy." },
          { selector: ".research-images-grid a:nth-child(7)", attr: "aria-label", value: "Otwórz ilustrację 7 w pełnym widoku" },
          { selector: ".research-images-grid a:nth-child(8)", attr: "data-caption", value: "Przekrojowy widok przestrzeni dla wyszukiwanej frazy QS (Quality Control), odsłaniający strukturę domeny wybraną przez kontekst klasyfikacji." },
          { selector: ".research-images-grid a:nth-child(8)", attr: "aria-label", value: "Otwórz ilustrację 8 w pełnym widoku" },
          { selector: ".knowledge-tab-image-wrap a:nth-child(1)", attr: "data-caption", value: "Widok aplikacji Knowledge Center prezentujący praktyczne zastosowanie uporządkowanych przestrzeni wiedzy." },
          { selector: ".knowledge-tab-image-wrap a:nth-child(1)", attr: "aria-label", value: "Otwórz podgląd KnowledgeCenter w pełnym widoku" },
          { selector: ".knowledge-tab-image-wrap a:nth-child(2)", attr: "data-caption", value: "Hierarchiczna mapa operacyjnych domen wiedzy, w której każdy obszar utrzymuje własną uporządkowaną przestrzeń informacji i kontekst dokumentów." },
          { selector: ".knowledge-tab-image-wrap a:nth-child(2)", attr: "aria-label", value: "Otwórz szczegółowy widok KnowledgeCenter w pełnym widoku" }
        ],
        html: {
          ".knowledge-tab > .knowledge-tab-text:last-of-type": "<strong>KnowledgeCenter już dziś uwalnia ponad 3 000 roboczogodzin rocznie w porównaniu z wcześniejszym sposobem realizacji tych samych procesów operacyjnych.</strong> <strong>Szacunek opiera się na skróceniu czasu realizacji procesów w rozwiązaniach, które zostały już wdrożone.</strong> <strong>Poza skróceniem czasu realizacji bieżących działań umożliwia także zadania, które wcześniej były zbyt czasochłonne, by wykonywać je regularnie i konsekwentnie.</strong> <strong>Daje natychmiastowy dostęp do użytecznej wiedzy w wielu obszarach, gdzie wcześniej uzyskanie podobnej widoczności wymagało dużego nakładu czasu i było znacznie trudniejsze.</strong> <strong>To działający zasób organizacyjny, który generuje wartość i oszczędności także wtedy, gdy nie ma mnie na miejscu.</strong>"
        }
      }
    }
  };

  function isSupportedLanguage(language) {
    return supportedLanguages.indexOf(language) !== -1;
  }

  function normalizeLanguage(language) {
    if (!language) {
      return null;
    }

    var shortCode = String(language).toLowerCase().split("-")[0];
    return isSupportedLanguage(shortCode) ? shortCode : null;
  }

  function detectLanguage() {
    var stored = normalizeLanguage(window.localStorage.getItem(STORAGE_KEY));
    if (stored) {
      return stored;
    }

    var browserLanguages = navigator.languages && navigator.languages.length
      ? navigator.languages
      : [navigator.language || navigator.userLanguage || "en"];

    for (var index = 0; index < browserLanguages.length; index += 1) {
      var normalized = normalizeLanguage(browserLanguages[index]);
      if (normalized) {
        return normalized;
      }
    }

    return "en";
  }

  function setText(selector, value, useHtml) {
    var elements = document.querySelectorAll(selector);
    if (!elements.length) {
      return;
    }

    elements.forEach(function (element) {
      if (useHtml) {
        element.innerHTML = value;
      } else {
        element.textContent = value;
      }
    });
  }

  function setAttribute(selector, attribute, value) {
    var elements = document.querySelectorAll(selector);
    if (!elements.length) {
      return;
    }

    elements.forEach(function (element) {
      element.setAttribute(attribute, value);
    });
  }

  function renderSwitchers(language) {
    var switchers = document.querySelectorAll(".language-switcher");
    if (!switchers.length) {
      return;
    }

    var assetBase = "images/core/flags/";
    var nextLanguage = language === "pl" ? "en" : "pl";
    var nextLanguageLabel = nextLanguage === "pl" ? "Polski" : "English";
    var nextLanguageFlag = nextLanguage === "pl" ? "pl.svg" : "en.svg";

    switchers.forEach(function (switcher) {
      switcher.setAttribute("aria-label", translations[language].switcherLabel);
      switcher.innerHTML =
        '<button type="button" class="language-switcher__button" data-language="' + nextLanguage + '" aria-label="Switch language to ' + nextLanguageLabel + '">' +
          '<img class="language-switcher__flag" src="' + assetBase + nextLanguageFlag + '" alt="" aria-hidden="true" />' +
        "</button>";
    });

    document.querySelectorAll(".language-switcher__button").forEach(function (button) {
      button.addEventListener("click", function () {
        var selectedLanguage = button.getAttribute("data-language");
        applyLanguage(selectedLanguage, true);
      });
    });
  }

  function getPageKey() {
    if (document.body.classList.contains("politics_version")) {
      return "portfolio";
    }

    return "home";
  }

  function applyLanguage(language, persist, options) {
    options = options || {};
    var normalizedLanguage = normalizeLanguage(language) || "en";
    var pageKey = getPageKey();
    var pageTranslations = translations[normalizedLanguage][pageKey];

    document.title = pageTranslations.title;

    Object.keys(pageTranslations.texts).forEach(function (selector) {
      var useHtml = pageTranslations.html && Object.prototype.hasOwnProperty.call(pageTranslations.html, selector);
      setText(selector, pageTranslations.texts[selector], useHtml);
    });

    if (pageTranslations.attrs) {
      pageTranslations.attrs.forEach(function (entry) {
        setAttribute(entry.selector, entry.attr, entry.value);
      });
    }

    if (
      pageKey === "portfolio" &&
      window.jQuery &&
      window.jQuery.fn &&
      window.jQuery.fn.slick &&
      !options.skipSliderReset
    ) {
      var slider = window.jQuery(".ct-slick-homepage");
      if (slider.length && slider.hasClass("slick-initialized")) {
        slider.slick("slickGoTo", 0, true);
      }
    }

    if (pageKey === "portfolio" && !options.skipDeferredSync) {
      window.setTimeout(function () {
        applyLanguage(normalizedLanguage, false, {
          skipDeferredSync: true,
          skipSliderReset: true
        });
      }, 0);

      window.setTimeout(function () {
        applyLanguage(normalizedLanguage, false, {
          skipDeferredSync: true,
          skipSliderReset: true
        });
      }, 300);
    }

    renderSwitchers(normalizedLanguage);

    if (persist) {
      window.localStorage.setItem(STORAGE_KEY, normalizedLanguage);
    }
  }

  document.addEventListener("DOMContentLoaded", function () {
    applyLanguage(detectLanguage(), false);
  });
})();
