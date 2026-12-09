/**
 * بيت الشواية — Shawaya House
 * GSAP + ScrollTrigger Motion Engine & Interactive UI
 */
(function () {
  'use strict';

  const CART_KEY = 'shawaya_house_cart_v1';

  /* --------------------------------------------------------------------------
     1. Order / Cart State (shared across all pages)
     -------------------------------------------------------------------------- */
  function loadCart() {
    try {
      const raw = localStorage.getItem(CART_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch (_) {
      return [];
    }
  }

  function saveCart(cart) {
    try {
      localStorage.setItem(CART_KEY, JSON.stringify(cart));
    } catch (_) {
      // Ignore storage errors in private browsing
    }
  }

  let cart = loadCart();

  function updateCartUI() {
    const totalCount = cart.reduce((sum, item) => sum + item.qty, 0);
    const totalAmount = cart.reduce((sum, item) => sum + item.qty * item.price, 0);

    document.querySelectorAll('[data-cart-count]').forEach((el) => {
      el.textContent = String(totalCount);
    });

    const totalEl = document.getElementById('cart-total-amount');
    if (totalEl) {
      totalEl.textContent = `${totalAmount} DA`;
    }

    const listEl = document.getElementById('cart-items-list');
    if (!listEl) return;

    if (cart.length === 0) {
      listEl.innerHTML = `
        <div style="padding: 28px 16px; text-align: center; background: var(--color-warm-bone); border-radius: 16px;">
          <p style="font-weight: 500; margin-bottom: 6px;">Votre sélection est vide</p>
          <p class="body-md" style="color: var(--color-smoke);">Ajoutez des brochettes, plats ou accompagnements pour préparer votre commande à emporter ou votre table.</p>
        </div>
      `;
      return;
    }

    listEl.innerHTML = cart
      .map(
        (item) => `
      <div class="cart-row">
        <div>
          <div style="font-weight: 500; font-size: 15px;">${item.nameFr}</div>
          <div class="body-md" style="color: var(--color-smoke);">
            <span class="ar-text">${item.nameAr}</span> · ${item.price} DA
          </div>
        </div>
        <div class="cart-row__controls">
          <button class="cart-step-btn" type="button" data-cart-dec="${item.id}" aria-label="Retirer un">−</button>
          <span style="min-width: 20px; text-align: center; font-weight: 700; font-size: 14px;">${item.qty}</span>
          <button class="cart-step-btn" type="button" data-cart-inc="${item.id}" aria-label="Ajouter un">+</button>
        </div>
      </div>
    `
      )
      .join('');
  }

  function addToCart(id) {
    if (!window.SHAWAYA_MENU) return;
    const item = window.SHAWAYA_MENU.find((m) => m.id === id);
    if (!item) return;

    const existing = cart.find((c) => c.id === id);
    if (existing) {
      existing.qty += 1;
    } else {
      cart.push({
        id: item.id,
        nameFr: item.nameFr,
        nameAr: item.nameAr,
        price: item.price,
        qty: 1
      });
    }
    saveCart(cart);
    updateCartUI();

    if (window.gsap) {
      document.querySelectorAll('[data-cart-count]').forEach((badge) => {
        gsap.fromTo(badge, { scale: 1.4 }, { scale: 1, duration: 0.35, ease: 'back.out(2)' });
      });
    }
  }

  function stepCart(id, delta) {
    const idx = cart.findIndex((c) => c.id === id);
    if (idx === -1) return;
    cart[idx].qty += delta;
    if (cart[idx].qty <= 0) {
      cart.splice(idx, 1);
    }
    saveCart(cart);
    updateCartUI();
  }

  /* --------------------------------------------------------------------------
     2. Order Drawer & Mobile Navigation
     -------------------------------------------------------------------------- */
  function initDrawers() {
    const drawer = document.getElementById('order-drawer');
    const backdrop = document.getElementById('order-drawer-backdrop');

    function openDrawer() {
      if (!drawer || !backdrop) return;
      drawer.classList.add('is-open');
      backdrop.classList.add('is-open');
      document.body.style.overflow = 'hidden';
    }

    function closeDrawer() {
      if (!drawer || !backdrop) return;
      drawer.classList.remove('is-open');
      backdrop.classList.remove('is-open');
      document.body.style.overflow = '';
    }

    document.querySelectorAll('[data-open-drawer]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.preventDefault();
        openDrawer();
      });
    });

    document.querySelectorAll('[data-close-drawer]').forEach((btn) => {
      btn.addEventListener('click', closeDrawer);
    });

    if (backdrop) {
      backdrop.addEventListener('click', closeDrawer);
    }

    // Event delegation for cart buttons
    document.addEventListener('click', (e) => {
      const addBtn = e.target.closest('[data-add-item]');
      if (addBtn) {
        addToCart(addBtn.getAttribute('data-add-item'));
        return;
      }

      const incBtn = e.target.closest('[data-cart-inc]');
      if (incBtn) {
        stepCart(incBtn.getAttribute('data-cart-inc'), 1);
        return;
      }

      const decBtn = e.target.closest('[data-cart-dec]');
      if (decBtn) {
        stepCart(decBtn.getAttribute('data-cart-dec'), -1);
        return;
      }
    });

    // Clear / Confirm summary action
    const clearBtn = document.getElementById('cart-clear-btn');
    if (clearBtn) {
      clearBtn.addEventListener('click', () => {
        cart = [];
        saveCart(cart);
        updateCartUI();
      });
    }

    const sendBtn = document.getElementById('cart-send-btn');
    if (sendBtn) {
      sendBtn.addEventListener('click', () => {
        if (cart.length === 0) {
          closeDrawer();
          return;
        }
        const modeEl = document.querySelector('input[name="drawer-mode"]:checked');
        const mode = modeEl ? modeEl.value : 'À emporter';
        const lines = cart.map((i) => `• ${i.qty}x ${i.nameFr} (${i.nameAr}) — ${i.qty * i.price} DA`);
        const total = cart.reduce((s, i) => s + i.qty * i.price, 0);
        const subject = encodeURIComponent(`Pré-commande بيت الشواية (${mode}) — ${total} DA`);
        const body = encodeURIComponent(
          `Bonjour Shawaya House (بيت الشواية),\n\nJe souhaite commander (${mode}) :\n${lines.join('\n')}\n\nTotal estimé : ${total} DA\nTéléphone client : `
        );
        window.location.href = `mailto:shawaya_house@hotmail.com?subject=${subject}&body=${body}`;
      });
    }

    // Mobile drawer toggle
    const mobileBtn = document.getElementById('mobile-menu-toggle');
    const mobileDrawer = document.getElementById('mobile-drawer');
    if (mobileBtn && mobileDrawer) {
      mobileBtn.addEventListener('click', () => {
        const isOpen = mobileDrawer.classList.toggle('is-open');
        mobileBtn.setAttribute('aria-expanded', String(isOpen));
        document.body.style.overflow = isOpen ? 'hidden' : '';
      });
    }

    updateCartUI();
  }

  /* --------------------------------------------------------------------------
     3. Interactive Menu Renderer & Filters
     -------------------------------------------------------------------------- */
  function renderMenuGrid(containerId, limit) {
    const grid = document.getElementById(containerId);
    if (!grid || !window.SHAWAYA_MENU) return;

    let activeCategory = 'all';

    function draw() {
      const items =
        activeCategory === 'all'
          ? window.SHAWAYA_MENU
          : window.SHAWAYA_MENU.filter((i) => i.category === activeCategory);

      const slice = limit ? items.slice(0, limit) : items;

      grid.innerHTML = slice
        .map(
          (item) => `
        <article class="menu-item-card gsap-menu-item">
          <div>
            <div class="menu-item-card__top">
              <div>
                <span class="pill-tag pill-tag--bone" style="margin-bottom: 8px;">${item.badge}</span>
                <h3 style="font-size: 18px; font-weight: 500; letter-spacing: -0.32px;">${item.nameFr}</h3>
                <div class="ar-text" style="font-size: 14px; color: var(--color-smoke); margin-top: 2px;">${item.nameAr}</div>
              </div>
              <div class="menu-item-card__price">${item.priceLabel}</div>
            </div>
            <p class="body-md" style="color: var(--color-smoke); margin-top: 10px;">${item.desc}</p>
          </div>
          <div class="menu-item-card__footer">
            <span class="caption-text" style="color: var(--color-graphite);">${item.unit}</span>
            <button type="button" class="qty-btn" data-add-item="${item.id}">+ Ajouter</button>
          </div>
        </article>
      `
        )
        .join('');

      if (window.gsap) {
        gsap.fromTo(
          grid.querySelectorAll('.gsap-menu-item'),
          { opacity: 0, y: 18 },
          { opacity: 1, y: 0, duration: 0.45, stagger: 0.04, ease: 'power3.out', clearProps: 'transform' }
        );
      }
    }

    const filterButtons = document.querySelectorAll('[data-menu-filter]');
    filterButtons.forEach((btn) => {
      btn.addEventListener('click', () => {
        filterButtons.forEach((b) => b.classList.remove('is-active'));
        btn.classList.add('is-active');
        activeCategory = btn.getAttribute('data-menu-filter') || 'all';
        draw();
      });
    });

    draw();
  }

  /* --------------------------------------------------------------------------
     4. Tabbed Feature Section (7shifts-faithful Orange + White split)
     -------------------------------------------------------------------------- */
  function initTabs() {
    const tabBtns = document.querySelectorAll('[data-tab-target]');
    const tabImg = document.getElementById('tab-feature-img');
    const tabTag = document.getElementById('tab-feature-tag');
    const tabTitle = document.getElementById('tab-feature-title');
    const tabDesc = document.getElementById('tab-feature-desc');
    const tabBullets = document.getElementById('tab-feature-bullets');
    const tabPanel = document.getElementById('tab-feature-split');

    if (!tabBtns.length || !tabTitle) return;

    const TAB_DATA = {
      comptoir: {
        img: 'rf7f-byt-alshwayh-food-2026-04-3.jpg',
        cropClass: 'photo-frame--crop-bl',
        tag: 'Vitrine Réfrigérée · Choix Direct',
        title: 'Choisissez vos brochettes fraîches directement au comptoir',
        desc: 'Chaque matin, nos brochettes d’escalope, viande, foie d’agneau, merguez et malfouf sont préparées à la main et disposées en vitrine sur lit de persil frais et poivrons.',
        bullets: [
          'Transparence totale : vous voyez exactement la fraîcheur de chaque pièce.',
          'Brochettes à l’unité dès 20 DA pour composer votre assiette au goût de chacun.',
          'Marinades maison (Chawarma, Mariné Royal, Cuisse Marinée) préparées sur place.'
        ]
      },
      braise: {
        img: 'ree1-byt-alshwayh-dishes-2026-04-3.jpg',
        cropClass: 'photo-frame--crop-br',
        tag: 'Feu de Braise · Cuisson Minute',
        title: 'Saisies sur charbon ardent pour un fumet authentique',
        desc: 'Aucun réchauffage : nos maîtres grilladins saisissent vos brochettes et cailles à la commande sur braise rougeoyante, avec ce goût fumé incomparable de بيت الشواية.',
        bullets: [
          'Double grille adaptée aux brochettes fines comme aux pièces épaisses.',
          'Assaisonnement minute et cuisson maîtrisée (tendre à cœur, doré en surface).',
          'Hmiss grillé directement au-dessus des braises pour accompagner vos viandes.'
        ]
      },
      surplace: {
        img: 'r712-byt-alshwayh-filet-mignon.jpg',
        cropClass: 'photo-frame--crop-bl',
        tag: 'Salle Chaleureuse · Bachdjerah',
        title: 'À table entre amis ou en famille dans une ambiance conviviale',
        desc: 'Installez-vous dans notre salle lumineuse à Bachdjerah et savourez nos assiettes complètes : viandachi, cuisses marinées, frites dorées, olives, salade algérienne et cherbet frais.',
        bullets: [
          'Assiettes généreuses avec frites maison, salade fraîche, olives et sauce maison.',
          'Entrées chaudes : bourek croustillant (70 DA) et camembert fondant (100 DA).',
          'Accueil rapide le midi comme le soir, seul, entre collègues ou en famille.'
        ]
      },
      emporter: {
        img: 'rfd2-byt-alshwayh-food-2026-04-4.jpg',
        cropClass: 'photo-frame--crop-bl',
        tag: 'Commandes Externes · À Emporter',
        title: 'Emportez la chaleur de la braise à la maison ou au bureau',
        desc: 'En sandwich baguette généreusement garni ou en barquettes familiales prêtes à partager, vos grillades arrivent chaudes et parfumées partout à Bachdjerah et environs.',
        bullets: [
          'Sandwichs grillades complets avec frites et sauce maison bien relevée.',
          'Conditionnement soigné pour conserver chaleur et moelleux jusqu’à votre table.',
          'Commande rapide par téléphone au 0794980494 avant votre passage.'
        ]
      }
    };

    tabBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        const key = btn.getAttribute('data-tab-target');
        const data = TAB_DATA[key];
        if (!data) return;

        tabBtns.forEach((b) => b.classList.remove('is-active'));
        btn.classList.add('is-active');

        const swap = () => {
          tabImg.src = data.img;
          tabImg.parentElement.classList.remove('photo-frame--crop-bl', 'photo-frame--crop-br');
          tabImg.parentElement.classList.add(data.cropClass);
          tabTag.textContent = data.tag;
          tabTitle.textContent = data.title;
          tabDesc.textContent = data.desc;
          tabBullets.innerHTML = data.bullets
            .map(
              (b) => `
            <div class="tabbed-feature-bullet">
              <span class="circle-mark circle-mark--dark" style="width: 20px; height: 20px; font-size: 11px;">✓</span>
              <span>${b}</span>
            </div>
          `
            )
            .join('');
        };

        if (window.gsap && tabPanel) {
          gsap.to(tabPanel, {
            opacity: 0.4,
            y: 8,
            duration: 0.16,
            onComplete: () => {
              swap();
              gsap.to(tabPanel, { opacity: 1, y: 0, duration: 0.35, ease: 'power3.out' });
            }
          });
        } else {
          swap();
        }
      });
    });
  }

  /* --------------------------------------------------------------------------
     5. GSAP + ScrollTrigger Choreography
     -------------------------------------------------------------------------- */
  function initAnimations() {
    if (!window.gsap) return;
    if (window.ScrollTrigger) {
      gsap.registerPlugin(ScrollTrigger);
    }

    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const curtain = document.getElementById('intro-curtain');

    if (prefersReduced) {
      if (curtain) curtain.style.display = 'none';
      return;
    }

    // Prepare hand-drawn SVG underline paths for stroke animation
    document.querySelectorAll('.script-underline-path').forEach((path) => {
      const length = path.getTotalLength ? path.getTotalLength() : 260;
      gsap.set(path, { strokeDasharray: length, strokeDashoffset: length });
    });

    // Hero Entrance Timeline (runs once on homepage or page load)
    const heroLines = document.querySelectorAll('.hero__line-inner');
    const heroFadeItems = document.querySelectorAll('.gsap-hero-fade');
    const heroPlate = document.querySelector('.hero-plate');
    const heroPlateImg = document.querySelector('.hero-plate__img');
    const heroSvgPath = document.querySelector('.hero .script-underline-path');

    const introTl = gsap.timeline({ defaults: { ease: 'power4.out' } });

    if (curtain) {
      const bar = curtain.querySelector('.intro-curtain__progress');
      introTl
        .to(bar, { scaleX: 1, duration: 0.55, ease: 'power2.inOut' })
        .to(curtain.querySelector('.intro-curtain__brand'), { y: -18, opacity: 0, duration: 0.35 }, '+=0.05')
        .to(curtain.querySelector('.intro-curtain__sub'), { y: -12, opacity: 0, duration: 0.3 }, '<')
        .to(curtain, {
          yPercent: -100,
          duration: 0.72,
          ease: 'expo.inOut',
          onComplete: () => {
            curtain.style.display = 'none';
          }
        });
    }

    if (heroLines.length) {
      introTl.fromTo(
        heroLines,
        { yPercent: 115, opacity: 0 },
        { yPercent: 0, opacity: 1, duration: 0.85, stagger: 0.1 },
        curtain ? '-=0.35' : 0
      );
    }

    if (heroSvgPath) {
      introTl.to(heroSvgPath, { strokeDashoffset: 0, duration: 0.75, ease: 'power2.out' }, '-=0.45');
    }

    if (heroFadeItems.length) {
      introTl.fromTo(
        heroFadeItems,
        { y: 24, opacity: 0 },
        { y: 0, opacity: 1, duration: 0.65, stagger: 0.08 },
        '-=0.5'
      );
    }

    if (heroPlate) {
      introTl.fromTo(
        heroPlate,
        { scale: 0.94, opacity: 0, y: 36 },
        { scale: 1, opacity: 1, y: 0, duration: 0.9, ease: 'power3.out' },
        '-=0.5'
      );
    }

    // Hero Plate Scroll Parallax & Depth Scrub
    if (window.ScrollTrigger && heroPlate && heroPlateImg) {
      gsap.to(heroPlateImg, {
        yPercent: -14,
        ease: 'none',
        scrollTrigger: {
          trigger: heroPlate,
          start: 'top bottom',
          end: 'bottom top',
          scrub: true
        }
      });

      gsap.to(heroPlate, {
        borderRadius: '24px',
        ease: 'none',
        scrollTrigger: {
          trigger: heroPlate,
          start: 'top 65%',
          end: 'bottom top',
          scrub: true
        }
      });
    }

    // Infinite Smooth Marquee Ticker
    const tickerTrack = document.getElementById('ticker-track');
    if (tickerTrack) {
      const clone = tickerTrack.innerHTML;
      tickerTrack.innerHTML += clone;
      gsap.to(tickerTrack, {
        xPercent: -50,
        duration: 28,
        ease: 'none',
        repeat: -1
      });
    }

    // ScrollTrigger Reveals across sections
    if (window.ScrollTrigger) {
      // Generic upward reveal
      gsap.utils.toArray('.gsap-reveal').forEach((el) => {
        gsap.fromTo(
          el,
          { y: 36, opacity: 0 },
          {
            y: 0,
            opacity: 1,
            duration: 0.75,
            ease: 'power3.out',
            scrollTrigger: {
              trigger: el,
              start: 'top 86%',
              once: true
            }
          }
        );
      });

      // Staggered Pastel Cards
      const pastelGrid = document.querySelector('.pastel-grid');
      if (pastelGrid) {
        gsap.fromTo(
          pastelGrid.querySelectorAll('.pastel-card'),
          { y: 40, opacity: 0, scale: 0.96 },
          {
            y: 0,
            opacity: 1,
            scale: 1,
            duration: 0.7,
            stagger: 0.1,
            ease: 'power3.out',
            clearProps: 'transform',
            scrollTrigger: {
              trigger: pastelGrid,
              start: 'top 82%',
              once: true
            }
          }
        );
      }

      // Comparison Cards Symmetric Reveal
      const compGrid = document.querySelector('.comparison-grid');
      if (compGrid) {
        const cards = compGrid.querySelectorAll('.comparison-card');
        if (cards[0]) {
          gsap.fromTo(
            cards[0],
            { x: -32, opacity: 0 },
            {
              x: 0,
              opacity: 1,
              duration: 0.8,
              ease: 'power3.out',
              scrollTrigger: { trigger: compGrid, start: 'top 82%', once: true }
            }
          );
        }
        if (cards[1]) {
          gsap.fromTo(
            cards[1],
            { x: 32, opacity: 0 },
            {
              x: 0,
              opacity: 1,
              duration: 0.8,
              ease: 'power3.out',
              scrollTrigger: { trigger: compGrid, start: 'top 82%', once: true }
            }
          );
        }
      }

      // Dark Photo Band Parallax + SVG Underline Trigger
      const darkBand = document.querySelector('.dark-photo-band');
      const darkBg = document.querySelector('.dark-photo-band__bg');
      if (darkBand && darkBg) {
        gsap.to(darkBg, {
          yPercent: -15,
          ease: 'none',
          scrollTrigger: {
            trigger: darkBand,
            start: 'top bottom',
            end: 'bottom top',
            scrub: true
          }
        });
      }

      // Section SVG underlines draw when scrolled into view
      document.querySelectorAll('.section .script-underline-path').forEach((path) => {
        gsap.to(path, {
          strokeDashoffset: 0,
          duration: 0.85,
          ease: 'power2.out',
          scrollTrigger: {
            trigger: path,
            start: 'top 85%',
            once: true
          }
        });
      });

      // Animated Stat Counters (À Propos & Hero)
      document.querySelectorAll('[data-count-to]').forEach((counter) => {
        const target = parseInt(counter.getAttribute('data-count-to'), 10);
        const suffix = counter.getAttribute('data-count-suffix') || '';
        const obj = { val: 0 };
        gsap.to(obj, {
          val: target,
          duration: 1.5,
          ease: 'power2.out',
          scrollTrigger: {
            trigger: counter,
            start: 'top 88%',
            once: true
          },
          onUpdate: () => {
            counter.textContent = Math.round(obj.val) + suffix;
          }
        });
      });

      // Gallery image clip-path curtain reveal
      gsap.utils.toArray('.gsap-photo-reveal').forEach((tile) => {
        gsap.fromTo(
          tile,
          { clipPath: 'inset(10% 0% 0% 0% round 20px)', opacity: 0.2 },
          {
            clipPath: 'inset(0% 0% 0% 0% round 20px)',
            opacity: 1,
            duration: 0.9,
            ease: 'power3.out',
            scrollTrigger: {
              trigger: tile,
              start: 'top 85%',
              once: true
            }
          }
        );
      });
    }
  }

  /* --------------------------------------------------------------------------
     6. Contact Form Handler
     -------------------------------------------------------------------------- */
  function initContactForm() {
    const form = document.getElementById('contact-form');
    const feedback = document.getElementById('contact-form-feedback');
    if (!form || !feedback) return;

    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const data = new FormData(form);
      const name = data.get('name') || 'Client';
      const service = data.get('service') || 'Table sur place';
      const people = data.get('people') || '2';
      const phone = data.get('phone') || '';
      const message = data.get('message') || '';

      feedback.style.display = 'block';
      feedback.innerHTML = `
        <strong>Demande préparée pour ${name} !</strong><br>
        Service : ${service} (${people} pers.) · Tél : ${phone}.
        <div style="margin-top: 10px; display: flex; flex-wrap: wrap; gap: 8px;">
          <a class="btn-primary" style="padding: 8px 16px; font-size: 14px;" href="tel:0794980494">Confirmer par appel (0794980494)</a>
          <a class="btn-orange-outline" style="padding: 6px 14px; font-size: 14px;" href="mailto:shawaya_house@hotmail.com?subject=${encodeURIComponent('Demande بيت الشواية - ' + service)}&body=${encodeURIComponent(`Nom: ${name}\nTéléphone: ${phone}\nService: ${service}\nPersonnes: ${people}\nMessage: ${message}`)}">Envoyer par Email</a>
        </div>
      `;

      if (window.gsap) {
        gsap.fromTo(feedback, { opacity: 0, y: 12 }, { opacity: 1, y: 0, duration: 0.4, ease: 'power3.out' });
      }
    });
  }

  document.addEventListener('DOMContentLoaded', () => {
    initDrawers();
    renderMenuGrid('home-menu-preview', 9);
    renderMenuGrid('full-menu-grid', null);
    initTabs();
    initContactForm();
    initAnimations();
  });
})();
