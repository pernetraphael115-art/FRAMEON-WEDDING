(() => {
  'use strict';

  /* ------------------------------------------------------------------------
     1. Safari Fallback for <dialog closedby="any">
     ------------------------------------------------------------------------ */
  if (!('closedBy' in HTMLDialogElement.prototype)) {
    const isOutside = (e, dialog) => {
      const r = dialog.getBoundingClientRect();
      return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
    };
    document.querySelectorAll('dialog[closedby="any"]').forEach((dialog) => {
      let pressedOutside = false;
      dialog.addEventListener('pointerdown', (e) => {
        pressedOutside = isOutside(e, dialog);
      });
      dialog.addEventListener('pointerup', (e) => {
        if (pressedOutside && isOutside(e, dialog)) dialog.close();
      });
    });
  }

  /* ------------------------------------------------------------------------
     2. Mobile Navigation Drawer
     ------------------------------------------------------------------------ */
  const mobileNav = document.getElementById('mobile-nav');
  const openNavBtn = document.getElementById('open-nav-btn');
  const closeNavBtn = document.getElementById('close-nav-btn');

  if (mobileNav && openNavBtn && closeNavBtn) {
    openNavBtn.addEventListener('click', () => mobileNav.showModal());
    closeNavBtn.addEventListener('click', () => mobileNav.close());
    mobileNav.querySelectorAll('a').forEach((link) => {
      link.addEventListener('click', () => mobileNav.close());
    });
  }

  /* ------------------------------------------------------------------------
     2b. Contact Popup Modal (<dialog>)
     ------------------------------------------------------------------------ */
  const contactDialog = document.getElementById('contact-dialog');
  const closeContactBtn = document.getElementById('close-contact-btn');

  if (contactDialog) {
    document.querySelectorAll('[data-open-contact]').forEach((trigger) => {
      trigger.addEventListener('click', () => {
        if (mobileNav?.open) mobileNav.close();
        contactDialog.showModal();
      });
    });

    closeContactBtn?.addEventListener('click', () => contactDialog.close());
  }

  document.querySelectorAll('[data-open-dialog]').forEach((trigger) => {
    trigger.addEventListener('click', () => {
      const target = document.getElementById(trigger.dataset.openDialog);
      target?.showModal();
    });
  });

  document.querySelectorAll('[data-close-dialog]').forEach((btn) => {
    btn.addEventListener('click', () => {
      btn.closest('dialog')?.close();
    });
  });

  /* ------------------------------------------------------------------------
     2c. Hero Triptych Mobile Centering (focus on middle photo at arrival)
     ------------------------------------------------------------------------ */
  const heroTriptych = document.querySelector('.hero-triptych');
  if (heroTriptych) {
    let heroTouched = false;
    const markHeroTouched = () => {
      heroTouched = true;
    };
    heroTriptych.addEventListener('pointerdown', markHeroTouched, { passive: true, once: true });
    heroTriptych.addEventListener('touchstart', markHeroTouched, { passive: true, once: true });
    heroTriptych.addEventListener('wheel', markHeroTouched, { passive: true, once: true });

    const centerHeroTriptych = () => {
      if (heroTouched || window.innerWidth >= 720) return;
      const mid = heroTriptych.children[1];
      if (!mid || heroTriptych.clientWidth === 0) return;
      heroTriptych.style.scrollSnapType = 'none';
      heroTriptych.scrollLeft = Math.max(
        0,
        mid.offsetLeft - (heroTriptych.clientWidth - mid.offsetWidth) / 2
      );
      requestAnimationFrame(() => {
        heroTriptych.style.scrollSnapType = '';
      });
    };

    centerHeroTriptych();
    window.addEventListener('pageshow', centerHeroTriptych, { passive: true });
    window.matchMedia('(max-width: 719px)').addEventListener('change', (e) => {
      if (e.matches) {
        heroTouched = false;
        centerHeroTriptych();
      }
    });
  }

  /* ------------------------------------------------------------------------
     3. Marquee Gallery & Lightbox (<dialog>)
     ------------------------------------------------------------------------ */
  const marqueeGallery = document.getElementById('marquee-gallery');
  const marqueeToggle = document.getElementById('marquee-toggle');

  if (marqueeGallery) {
    marqueeGallery.querySelectorAll('.marquee-track').forEach((track) => {
      const clone = track.cloneNode(true);
      clone.setAttribute('aria-hidden', 'true');
      clone.querySelectorAll('button').forEach((b) => b.setAttribute('tabindex', '-1'));
      track.parentElement.append(clone);
      // Merge into one seamless flex track
      while (clone.firstChild) {
        track.append(clone.firstChild);
      }
      clone.remove();
    });

    // Switch horizontally-clipped marquee images from lazy to eager before the section enters view
    const marqueeImages = Array.from(marqueeGallery.querySelectorAll('img'));
    const warmMarqueeImages = () => {
      marqueeImages.forEach((img) => {
        if (img.loading === 'lazy') {
          img.loading = 'eager';
        }
        if (typeof img.decode === 'function') {
          img.decode().catch(() => {});
        }
      });
    };

    if ('IntersectionObserver' in window) {
      const marqueeObserver = new IntersectionObserver(
        (entries, observer) => {
          if (entries.some((entry) => entry.isIntersecting)) {
            warmMarqueeImages();
            observer.disconnect();
          }
        },
        { rootMargin: '1200px 0px' }
      );
      marqueeObserver.observe(marqueeGallery);
    } else {
      warmMarqueeImages();
    }

    marqueeToggle?.addEventListener('click', () => {
      const paused = marqueeGallery.classList.toggle('is-paused');
      marqueeToggle.textContent = paused ? 'Reprendre le défilement' : 'Mettre en pause';
    });
  }

  const lightbox = document.getElementById('gallery-lightbox');
  const lightboxImg = document.getElementById('lightbox-img');
  const lightboxCounter = document.getElementById('lightbox-counter');
  const prevBtn = document.getElementById('lightbox-prev');
  const nextBtn = document.getElementById('lightbox-next');
  const closeLightboxBtn = document.getElementById('lightbox-close');
  const allGalleryBtns = [...document.querySelectorAll('.gallery-item')];
  const uniquePhotos = [];
  allGalleryBtns.forEach((btn) => {
    const idx = Number(btn.dataset.index);
    if (!Number.isNaN(idx) && !uniquePhotos[idx]) {
      uniquePhotos[idx] = {
        src: btn.dataset.full || btn.querySelector('img').src,
        alt: btn.querySelector('img').alt,
      };
    }
  });
  let currentIndex = 0;

  const showImageAt = (index) => {
    if (!uniquePhotos.length) return;
    currentIndex = (index + uniquePhotos.length) % uniquePhotos.length;
    const item = uniquePhotos[currentIndex];
    lightboxImg.src = item.src;
    lightboxImg.alt = item.alt;
    lightboxCounter.textContent = `${currentIndex + 1} / ${uniquePhotos.length}`;
  };

  if (lightbox && uniquePhotos.length) {
    allGalleryBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        showImageAt(Number(btn.dataset.index) || 0);
        lightbox.showModal();
      });
    });

    prevBtn?.addEventListener('click', () => showImageAt(currentIndex - 1));
    nextBtn?.addEventListener('click', () => showImageAt(currentIndex + 1));
    closeLightboxBtn?.addEventListener('click', () => lightbox.close());

    lightbox.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        showImageAt(currentIndex - 1);
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        showImageAt(currentIndex + 1);
      }
    });
  }

  /* ------------------------------------------------------------------------
     4. Interactive Pricing Calculator & Live Summary
     ------------------------------------------------------------------------ */
  const offerCards = [...document.querySelectorAll('.pricing-card[data-offer]')];
  const addonCheckboxes = [...document.querySelectorAll('.addon-checkbox')];
  const quoteTitle = document.getElementById('quote-offer-title');
  const quoteOptionsBadge = document.getElementById('quote-options-badge');
  const quoteTotal = document.getElementById('quote-total');
  const quoteIncludes = document.getElementById('quote-includes');
  const applyQuoteBtn = document.getElementById('apply-quote-btn');
  const formulaSelect = document.getElementById('formule');
  const optionsInput = document.getElementById('options-selected');

  const OFFER_DETAILS = {
    photo: {
      title: 'Photo — Photographie de mariage',
      items: [
        '2 photographes le jour du mariage',
        'Présence tout au long du mariage',
        'Photos de groupe avec vos proches durant la journée',
        'Séance couple « Love » des mariés le jour J',
        'Minimum 500 photos éditées & galerie privée en ligne',
        'Album photo inclus, composé à partir de votre sélection',
      ],
    },
    video: {
      title: 'Vidéo — Film de mariage',
      items: [
        '2 vidéastes le jour du mariage pour ne rater aucun instant : préparatifs filmés en parallèle, deux angles simultanés lors des temps forts et réactions de vos proches captées sur le vif',
        'Présence tout au long du mariage',
        'Film de mariage dans le style de votre choix',
        'Étalonnage cinéma & montage soigné',
      ],
    },
    duo: {
      title: 'Signature — Photo & Vidéo',
      items: [
        '2 vidéastes + 1 photographe le jour du mariage (3 créatifs dédiés) pour couvrir les préparatifs en parallèle, filmer chaque moment fort sous deux angles et capturer toutes les émotions sur le vif',
        'Présence continue des préparatifs à la soirée',
        'Photos de groupe & séance « Love » des mariés le jour J',
        'Minimum 500 photos éditées & galerie privée en ligne',
        'Album photo inclus, composé à partir de votre sélection',
        'Film de mariage dans le style de votre choix',
      ],
    },
  };

  let activeCard = offerCards.find((c) => c.classList.contains('is-selected')) || offerCards[2];

  const formatEur = (n) => `${n.toLocaleString('fr-FR')} € HT`;

  const updateQuoteSummary = () => {
    if (!activeCard || !quoteTotal || !quoteIncludes || !quoteTitle) return;
    const offerKey = activeCard.dataset.offer;
    const basePrice = Number(activeCard.dataset.price || 0);
    const checkedAddons = addonCheckboxes.filter((cb) => cb.checked);
    const addonsTotal = checkedAddons.reduce((sum, cb) => sum + Number(cb.dataset.price || 0), 0);
    const total = basePrice + addonsTotal;

    quoteTitle.textContent = OFFER_DETAILS[offerKey]?.title || '';
    if (quoteOptionsBadge) {
      const count = checkedAddons.length;
      quoteOptionsBadge.textContent = count === 0
        ? 'Formule de base (aucune option ajoutée)'
        : count === 1
          ? 'Formule de base + 1 option ajoutée'
          : `Formule de base + ${count} options ajoutées`;
    }
    quoteTotal.textContent = formatEur(total);

    quoteTotal.classList.remove('is-updating');
    void quoteTotal.offsetWidth;
    quoteTotal.classList.add('is-updating');

    const items = [
      ...(OFFER_DETAILS[offerKey]?.items || []),
      ...checkedAddons.map((cb) => cb.dataset.summary || cb.value),
    ];
    quoteIncludes.innerHTML = items.map((txt) => `<li>${txt}</li>`).join('');
  };

  offerCards.forEach((card) => {
    const btn = card.querySelector('.select-offer-btn');
    const selectCard = () => {
      offerCards.forEach((c) => {
        c.classList.remove('is-selected');
        const b = c.querySelector('.select-offer-btn');
        if (b) {
          b.textContent = 'Choisir cette offre';
          b.classList.remove('btn--dark');
          b.classList.add('btn--gold');
        }
      });
      card.classList.add('is-selected');
      if (btn) {
        btn.textContent = 'Offre sélectionnée ✓';
        btn.classList.remove('btn--gold');
        btn.classList.add('btn--dark');
      }
      activeCard = card;
      updateQuoteSummary();
    };
    card.addEventListener('click', (e) => {
      if (e.target.closest('button') === btn) return;
      if (e.target.closest('summary, a')) return;
      selectCard();
    });
    btn?.addEventListener('click', selectCard);
  });

  const offerDetails = [...document.querySelectorAll('.offer-details')];
  if (offerDetails.length) {
    const desktopOffersQuery = window.matchMedia('(min-width: 720px)');
    const syncOfferDetails = (isDesktop) => {
      offerDetails.forEach((detail) => {
        detail.open = isDesktop;
      });
    };
    syncOfferDetails(desktopOffersQuery.matches);
    desktopOffersQuery.addEventListener('change', (e) => syncOfferDetails(e.matches));
  }

  addonCheckboxes.forEach((cb) => cb.addEventListener('change', updateQuoteSummary));

  applyQuoteBtn?.addEventListener('click', () => {
    if (formulaSelect && activeCard) {
      formulaSelect.value = activeCard.dataset.label;
    }
    if (optionsInput) {
      const chosen = addonCheckboxes.filter((cb) => cb.checked).map((cb) => cb.value);
      optionsInput.value = chosen.length
        ? `${chosen.join(' · ')} — Total : ${quoteTotal?.textContent || ''}`
        : `Aucune option — Total : ${quoteTotal?.textContent || ''}`;
    }
  });

  updateQuoteSummary();

  /* ------------------------------------------------------------------------
     5. Accessible Form Validation (:user-invalid + ARIA sync + polite announcer)
     ------------------------------------------------------------------------ */
  const form = document.getElementById('contact-form');
  const formStatus = document.getElementById('form-status');

  if (form) {
    const linkError = (el, shown) => {
      const errorId = el.dataset.error;
      if (!errorId) return;
      const ids = (el.getAttribute('aria-describedby') || '')
        .split(/\s+/)
        .filter((id) => id && id !== errorId);
      if (shown) ids.push(errorId);
      if (ids.length) el.setAttribute('aria-describedby', ids.join(' '));
      else el.removeAttribute('aria-describedby');
    };

    const announcer = document.createElement('div');
    announcer.setAttribute('aria-live', 'polite');
    announcer.classList.add('visually-hidden');
    document.body.append(announcer);

    let announceTimer;
    let announcedField;
    const flagged = new WeakSet();
    const announced = new WeakSet();

    const spokenText = (node) => {
      const copy = node.cloneNode(true);
      copy.querySelectorAll('[aria-hidden="true"]').forEach((n) => n.remove());
      return copy.textContent.replace(/\s+/g, ' ').trim();
    };

    const announceError = (el) => {
      const error = document.getElementById(el.dataset.error);
      if (!error) return;
      const label = el.labels?.[0] ? `${spokenText(el.labels[0])} : ` : '';
      clearTimeout(announceTimer);
      announcer.textContent = '';
      announcedField = el;
      announceTimer = setTimeout(() => {
        announcer.textContent = label + spokenText(error);
      }, 500);
    };

    const supportsUserInvalid = CSS.supports('selector(:user-invalid)');
    const dirtyState = new WeakMap();

    const syncAria = (el, announce = false) => {
      if (!el.matches?.('input, select, textarea')) return;
      if (el.name === 'website' || el.name === 'botcheck') return; // honeypot

      const state = dirtyState.get(el);
      const invalid =
        !el.validity.valid &&
        Boolean(state?.hasSubmittedInvalid || (supportsUserInvalid ? el.matches(':user-invalid') : state?.hasBlurred));

      el.classList.toggle('user-invalid-fallback', invalid);

      if (invalid) {
        if (announce && !announced.has(el)) {
          announceError(el);
          announced.add(el);
        }
        el.setAttribute('aria-invalid', 'true');
        linkError(el, true);
        flagged.add(el);
      } else if (flagged.has(el) || el.getAttribute('aria-invalid') !== 'true') {
        if (state && el.validity.valid) state.hasSubmittedInvalid = false;
        el.setAttribute('aria-invalid', 'false');
        linkError(el, false);
        flagged.delete(el);
        announced.delete(el);
        if (announcedField === el) {
          clearTimeout(announceTimer);
          announcer.textContent = '';
        }
        if (
          formStatus?.classList.contains('is-error') &&
          [...form.elements].every((ctrl) => !ctrl.validity || ctrl.validity.valid)
        ) {
          formStatus.hidden = true;
          formStatus.classList.remove('is-error');
          formStatus.textContent = '';
        }
      }
    };

    form.querySelectorAll('input, select, textarea').forEach((el) => {
      if (el.name !== 'website' && el.name !== 'botcheck') el.setAttribute('aria-invalid', 'false');
    });

    form.addEventListener('blur', (e) => {
      const state = dirtyState.get(e.target) || { hasInteracted: false, hasBlurred: false, hasSubmittedInvalid: false };
      state.hasBlurred = true;
      dirtyState.set(e.target, state);
      syncAria(e.target, true);
    }, true);

    form.addEventListener('input', (e) => {
      const state = dirtyState.get(e.target) || { hasInteracted: false, hasBlurred: false, hasSubmittedInvalid: false };
      state.hasInteracted = true;
      dirtyState.set(e.target, state);
      if (e.target.hasAttribute('aria-invalid')) syncAria(e.target);
    });

    form.addEventListener('change', (e) => {
      const state = dirtyState.get(e.target) || { hasInteracted: true, hasBlurred: true, hasSubmittedInvalid: false };
      state.hasBlurred = true;
      dirtyState.set(e.target, state);
      syncAria(e.target, true);
    }, true);

    form.addEventListener('invalid', (e) => {
      if (e.target.name === 'website' || e.target.name === 'botcheck') return;
      const state = dirtyState.get(e.target) || { hasInteracted: true, hasBlurred: true, hasSubmittedInvalid: false };
      state.hasInteracted = true;
      state.hasBlurred = true;
      state.hasSubmittedInvalid = true;
      dirtyState.set(e.target, state);
      announced.add(e.target);
      syncAria(e.target);
    }, true);

    const emailInput = document.getElementById('email');
    const telInput = document.getElementById('telephone');

    const clearContactChannelError = () => {
      telInput?.setCustomValidity('');
      if (telInput) {
        const telState = dirtyState.get(telInput);
        if (telState) telState.hasSubmittedInvalid = false;
        syncAria(telInput);
      }
    };
    emailInput?.addEventListener('input', clearContactChannelError);
    telInput?.addEventListener('input', clearContactChannelError);

    const submitBtn = form.querySelector('button[type="submit"]');
    const defaultSubmitLabel = submitBtn?.textContent || 'Envoyer';

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      if ((form.website && form.website.value) || form.botcheck?.checked) return; // honeypot

      if (emailInput && telInput) {
        const hasEmail = emailInput.value.trim().length > 0;
        const hasTel = telInput.value.trim().length > 0;
        telInput.setCustomValidity(!hasEmail && !hasTel ? 'Indiquez au moins un email ou un numéro de téléphone.' : '');
      }

      if (!form.checkValidity()) {
        if (formStatus) {
          formStatus.hidden = false;
          formStatus.classList.add('is-error');
          formStatus.textContent = 'Merci de compléter les champs indiqués en rouge ci-dessus avant d’envoyer.';
        }
        const firstInvalid = form.querySelector(':invalid');
        firstInvalid?.focus();
        return;
      }

      const data = new FormData(form);
      const nom = String(data.get('nom') || '').trim();
      const prenom = String(data.get('prenom') || '').trim();
      const rawEmail = String(data.get('email') || '').trim();
      const email = rawEmail || 'Non renseigné';
      const telephone = String(data.get('telephone') || '').trim() || 'Non renseigné';
      const date = String(data.get('date') || '').trim() || 'Non précisée';
      const formule = String(data.get('formule') || '').trim() || 'Non précisée';
      const options = String(data.get('options') || '').trim() || 'Aucune';
      const message = String(data.get('message') || '').trim();

      const payload = {
        access_key: String(data.get('access_key') || 'b4b9c2c3-71e1-4ae4-8bd9-2d0d72a4bf00'),
        subject: `Demande mariage — ${prenom} ${nom} (${formule})`.trim(),
        from_name: `${prenom} ${nom}`.trim() || 'FrameOn Wedding',
        Nom: `${prenom} ${nom}`.trim(),
        Email: email,
        Telephone: telephone,
        'Date / Lieu': date,
        'Formule souhaitee': formule,
        Options: options,
        Message: message,
        botcheck: ''
      };
      if (rawEmail) payload.replyto = rawEmail;

      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.textContent = 'Envoi en cours…';
      }
      if (formStatus) {
        formStatus.hidden = true;
        formStatus.classList.remove('is-error');
        formStatus.textContent = '';
      }

      try {
        const res = await fetch('https://api.web3forms.com/submit', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Accept: 'application/json'
          },
          body: JSON.stringify(payload)
        });
        const result = await res.json().catch(() => ({}));
        if (!res.ok || !result.success) {
          throw new Error(result.message || 'Erreur lors de l’envoi');
        }

        form.reset();
        form.querySelectorAll('input, select, textarea').forEach((el) => {
          dirtyState.delete(el);
          if (el.name !== 'website' && el.name !== 'botcheck' && el.type !== 'hidden' && el.type !== 'checkbox') {
            el.classList.remove('user-invalid-fallback');
            el.setAttribute('aria-invalid', 'false');
            linkError(el, false);
          }
        });

        if (formStatus) {
          formStatus.hidden = false;
          formStatus.classList.remove('is-error');
          formStatus.textContent = '';
          const title = document.createElement('strong');
          title.className = 'form-status-title';
          title.textContent = 'Demande bien reçue';
          const copy = document.createTextNode(
            'Merci pour votre message — Matthis & Raphaël vous contacteront d’ici peu.'
          );
          formStatus.append(title, copy);
        }
      } catch (err) {
        console.error('Contact form submission failed:', err);
        const subject = encodeURIComponent(`Demande mariage — ${prenom} ${nom} (${formule})`);
        const body = encodeURIComponent(
          `Bonjour,\n\nNom : ${prenom} ${nom}\nEmail : ${email}\nTéléphone : ${telephone}\nDate / Lieu : ${date}\nFormule souhaitée : ${formule}\nOptions : ${options}\n\nMessage :\n${message}`
        );
        if (formStatus) {
          formStatus.hidden = false;
          formStatus.classList.add('is-error');
          formStatus.textContent = "L'envoi automatique n'a pas abouti pour le moment. Vous pouvez réessayer ou ";
          const link = document.createElement('a');
          link.href = `mailto:raphael@frameonws.com?cc=matthis@frameonws.com&subject=${subject}&body=${body}`;
          link.textContent = "l'envoyer directement par email";
          link.style.textDecoration = 'underline';
          link.style.fontWeight = '600';
          formStatus.append(link, '.');
        }
      } finally {
        if (submitBtn) {
          submitBtn.disabled = false;
          submitBtn.textContent = defaultSubmitLabel;
        }
      }
    });
  }

  /* ------------------------------------------------------------------------
     6. Cal.com Discovery Call Booking (Modal & In-page Section)
     ------------------------------------------------------------------------ */
  const DEFAULT_CAL_LINK = 'matthis-pernet-frameon/appel-decouverte-frameon-wedding';
  let calBooted = false;

  const ensureCal = () => {
    if (calBooted) return;
    calBooted = true;
    (function (C, A, L) {
      const p = (a, ar) => { a.q.push(ar); };
      const d = C.document;
      C.Cal = C.Cal || function () {
        const cal = C.Cal;
        const ar = arguments;
        if (!cal.loaded) {
          cal.ns = {};
          cal.q = cal.q || [];
          d.head.appendChild(d.createElement('script')).src = A;
          cal.loaded = true;
        }
        if (ar[0] === L) {
          const api = function () { p(api, arguments); };
          const namespace = ar[1];
          api.q = api.q || [];
          if (typeof namespace === 'string') {
            cal.ns[namespace] = cal.ns[namespace] || api;
            p(cal.ns[namespace], ar);
            p(cal, ['initNamespace', namespace]);
          } else {
            p(cal, ar);
          }
          return;
        }
        p(cal, ar);
      };
    })(window, 'https://app.cal.com/embed/embed.js', 'init');

    window.Cal('init', { origin: 'https://app.cal.com' });
    window.Cal('ui', {
      theme: 'light',
      styles: { branding: { brandColor: '#c8a46a' } },
      cssVarsPerTheme: {
        light: { 'cal-brand': '#c8a46a', 'cal-brand-emphasis': '#000000' },
      },
      hideEventTypeDetails: true,
      showTimezoneWhenEventDetailsHidden: true,
      layout: 'month_view',
    });
  };

  const openCalModal = (calLink = DEFAULT_CAL_LINK) => {
    if (contactDialog?.open) contactDialog.close();
    ensureCal();
    window.Cal('modal', {
      calLink,
      config: { theme: 'light', layout: 'month_view' },
    });
  };

  document.querySelectorAll('[data-open-cal-modal]').forEach((btn) => {
    btn.addEventListener('click', () => {
      openCalModal(btn.dataset.calLink || DEFAULT_CAL_LINK);
    });
  });

  const bookingBtn = document.querySelector('[data-load-wedding-booking]');
  if (bookingBtn) {
    bookingBtn.addEventListener('click', () => {
      const calLink = bookingBtn.dataset.calLink || DEFAULT_CAL_LINK;
      if (window.innerWidth < 860) {
        openCalModal(calLink);
        return;
      }
      const container = document.querySelector('[data-wedding-booking]');
      if (!container) return;
      ensureCal();
      container.innerHTML = '<div id="cal-wedding-inline" class="cal-inline-widget" aria-label="Agenda de prise de rendez-vous"></div>';
      window.Cal('inline', {
        elementOrSelector: '#cal-wedding-inline',
        calLink,
        layout: 'month_view',
        config: { theme: 'light', layout: 'month_view' },
      });
    });
  }
})();
