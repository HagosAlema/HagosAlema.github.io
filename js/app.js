// Hagos Portfolio — core interactions (shared by the homepage and case studies)

document.documentElement.classList.add('js');

// Interface strings in English and Korean; the page's <html lang> picks one
const LANG = document.documentElement.lang === 'ko' ? 'ko' : 'en';
const STRINGS = {
  en: {
    toLight: 'Switch to light theme',
    toDark: 'Switch to dark theme',
    openMenu: 'Open menu',
    closeMenu: 'Close menu',
    copied: 'Copied',
    toTop: 'Go to top',
    selected: 'Selected',
    fixErrors: 'Please correct form errors before sending.',
    sending: 'Sending...',
    sent: 'Thank you! Hagos will get back to you shortly.',
    failed: 'Your message could not be sent. Please try again, or email hagosalema.mit@gmail.com.'
  },
  ko: {
    toLight: '라이트 테마로 전환',
    toDark: '다크 테마로 전환',
    openMenu: '메뉴 열기',
    closeMenu: '메뉴 닫기',
    copied: '복사됨',
    toTop: '맨 위로',
    selected: '선택됨',
    fixErrors: '보내기 전에 입력 내용을 확인해 주세요.',
    sending: '보내는 중...',
    sent: '감사합니다! 곧 답장 드리겠습니다.',
    failed: '메시지를 보내지 못했습니다. 다시 시도하시거나 hagosalema.mit@gmail.com으로 이메일을 보내 주세요.'
  }
};
const t = (key) => STRINGS[LANG][key];

document.addEventListener('DOMContentLoaded', () => {
  initTheme();
  initLanguageSwitch();
  initHeader();
  initScrollAnimations();
  initCopyButtons();
  initProjectDialogs();
  initContactForm();
  initToTop();
});

// Theme: follow the system until the visitor picks one, then remember it
function initTheme() {
  const root = document.documentElement;
  const themeToggle = document.getElementById('theme-toggle');
  const media = window.matchMedia('(prefers-color-scheme: dark)');

  const apply = (theme) => {
    root.setAttribute('data-theme', theme);
    root.style.colorScheme = theme;
    if (themeToggle) {
      themeToggle.setAttribute('aria-label', theme === 'dark' ? t('toLight') : t('toDark'));
    }
  };

  let saved = null;
  try { saved = localStorage.getItem('theme'); } catch (e) { /* storage blocked */ }
  apply(saved === 'light' || saved === 'dark' ? saved : (media.matches ? 'dark' : 'light'));

  media.addEventListener?.('change', (e) => {
    let stored = null;
    try { stored = localStorage.getItem('theme'); } catch (err) { /* ignore */ }
    if (!stored) apply(e.matches ? 'dark' : 'light');
  });

  if (!themeToggle) return;
  themeToggle.addEventListener('click', () => {
    const next = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
    apply(next);
    try { localStorage.setItem('theme', next); } catch (e) { /* ignore */ }
  });
}

// Header, active section and mobile menu
function initHeader() {
  const header = document.getElementById('site-header');
  const mobileNavToggle = document.getElementById('mobile-nav-toggle');
  const mobileNav = document.getElementById('mobile-nav');
  const navLinks = document.querySelectorAll('.nav-link, .mobile-nav-link');

  const onScroll = () => {
    if (header) header.classList.toggle('scrolled', window.scrollY > 8);
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  // Highlight the nav link of the section in view
  const linkedSections = Array.from(navLinks)
    .map(link => link.getAttribute('href'))
    .filter(href => href && href.startsWith('#'))
    .map(href => document.querySelector(href))
    .filter(Boolean);

  if (linkedSections.length && 'IntersectionObserver' in window) {
    const setActive = (id) => {
      navLinks.forEach(link => {
        const on = link.getAttribute('href') === `#${id}`;
        link.classList.toggle('active', on);
        if (on) link.setAttribute('aria-current', 'location');
        else link.removeAttribute('aria-current');
      });
    };
    const sectionObserver = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) setActive(entry.target.id);
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    linkedSections.forEach(section => sectionObserver.observe(section));
    // Clear the highlight when back in the hero
    const hero = document.getElementById('hero');
    if (hero) {
      new IntersectionObserver((entries) => {
        if (entries[0].isIntersecting) setActive('');
      }, { rootMargin: '-45% 0px -50% 0px' }).observe(hero);
    }
  }

  // The mobile menu only exists on the homepage; case-study pages skip it
  if (!mobileNavToggle || !mobileNav) return;

  const isOpen = () => mobileNav.classList.contains('open');

  function openMobileMenu() {
    mobileNavToggle.setAttribute('aria-expanded', 'true');
    mobileNavToggle.setAttribute('aria-label', t('closeMenu'));
    mobileNav.classList.add('open');
    mobileNav.setAttribute('aria-hidden', 'false');
    document.body.classList.add('nav-open');
    const first = mobileNav.querySelector('a');
    if (first) setTimeout(() => first.focus(), 50);
  }

  function closeMobileMenu(returnFocus) {
    mobileNavToggle.setAttribute('aria-expanded', 'false');
    mobileNavToggle.setAttribute('aria-label', t('openMenu'));
    mobileNav.classList.remove('open');
    mobileNav.setAttribute('aria-hidden', 'true');
    document.body.classList.remove('nav-open');
    if (returnFocus) mobileNavToggle.focus();
  }

  mobileNavToggle.addEventListener('click', () => {
    if (isOpen()) closeMobileMenu(false);
    else openMobileMenu();
  });

  mobileNav.querySelectorAll('a').forEach(link => {
    link.addEventListener('click', () => closeMobileMenu(false));
  });

  document.addEventListener('keydown', (e) => {
    if (!isOpen()) return;
    if (e.key === 'Escape') {
      closeMobileMenu(true);
      return;
    }
    // Keep Tab inside the menu and its toggle while it is open
    if (e.key === 'Tab') {
      const focusables = [mobileNavToggle, ...mobileNav.querySelectorAll('a')];
      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    }
  });

  // Close the sheet if the window grows past the mobile breakpoint
  window.matchMedia('(min-width: 1081px)').addEventListener?.('change', (e) => {
    if (e.matches && isOpen()) closeMobileMenu(false);
  });
}

// Scroll entrance reveals
function initScrollAnimations() {
  const targets = document.querySelectorAll('.reveal, .sec-head, .sec-ref-solo');
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  if (reduce || !('IntersectionObserver' in window)) {
    targets.forEach(el => el.classList.add('visible'));
    return;
  }

  const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('visible');
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });

  targets.forEach(el => observer.observe(el));
}

// Language switch: keep the visitor's place (the #section) and remember the choice
function initLanguageSwitch() {
  document.querySelectorAll('.lang-switch a[hreflang]').forEach(link => {
    link.addEventListener('click', () => {
      try { localStorage.setItem('lang', link.getAttribute('hreflang')); } catch (e) { /* storage blocked */ }
      if (location.hash && !link.hash) link.hash = location.hash;
    });
  });
}

// Copy-to-clipboard buttons (Maven coordinates)
function initCopyButtons() {
  document.querySelectorAll('.copy-btn[data-copy]').forEach(btn => {
    const label = btn.textContent;
    btn.addEventListener('click', () => {
      const text = btn.getAttribute('data-copy');
      const done = (ok) => {
        if (!ok) {
          const code = btn.parentElement.querySelector('code');
          if (code) {
            const range = document.createRange();
            range.selectNodeContents(code);
            const sel = window.getSelection();
            sel.removeAllRanges();
            sel.addRange(range);
          }
        }
        btn.textContent = ok ? t('copied') : t('selected');
        btn.classList.toggle('copied', ok);
        setTimeout(() => {
          btn.textContent = label;
          btn.classList.remove('copied');
        }, 1600);
      };
      try {
        navigator.clipboard.writeText(text).then(() => done(true), () => done(false));
      } catch (e) {
        done(false);
      }
    });
  });
}

// Project details dialogs (kept for pages that use them)
function initProjectDialogs() {
  const openButtons = document.querySelectorAll('.open-dialog-btn');
  const dialogs = document.querySelectorAll('.project-dialog');

  openButtons.forEach(btn => {
    btn.addEventListener('click', () => {
      const dialog = document.getElementById(btn.getAttribute('data-dialog'));
      if (dialog) {
        dialog.showModal();
        document.body.style.overflow = 'hidden';
      }
    });
  });

  dialogs.forEach(dialog => {
    dialog.querySelector('.dialog-close-btn')?.addEventListener('click', () => dialog.close());
    dialog.addEventListener('click', (event) => {
      if (event.target === dialog) dialog.close();
    });
    dialog.addEventListener('close', () => {
      document.body.style.overflow = '';
    });
  });
}

// Contact form handler (Web3Forms)
function initContactForm() {
  const form = document.getElementById('contact-form');
  const toast = document.getElementById('contact-toast');
  const toastMessage = document.getElementById('toast-message');

  if (!form) return;

  const fields = form.querySelectorAll('input:not([type="checkbox"]), textarea');

  // Once a field has been marked, keep its error state in sync while typing
  fields.forEach(field => {
    field.addEventListener('input', () => {
      if (field.classList.contains('touched')) {
        field.setAttribute('aria-invalid', String(!field.checkValidity()));
      }
    });
    field.addEventListener('blur', () => {
      if (field.value.trim() !== '') {
        field.classList.add('touched');
        field.setAttribute('aria-invalid', String(!field.checkValidity()));
      }
    });
  });

  form.addEventListener('submit', (e) => {
    e.preventDefault();

    let firstInvalid = null;
    fields.forEach(field => {
      field.classList.add('touched');
      const valid = field.checkValidity() && field.value.trim() !== '';
      field.setAttribute('aria-invalid', String(!valid));
      if (!valid && !firstInvalid) firstInvalid = field;
    });

    if (firstInvalid) {
      firstInvalid.focus();
      showToast(t('fixErrors'), true);
      return;
    }

    // Send through Web3Forms (the access key is public by design)
    const submitBtn = form.querySelector('button[type="submit"]');
    const originalText = submitBtn.innerHTML;
    const name = document.getElementById('form-name').value.trim();
    const email = document.getElementById('form-email').value.trim();
    const message = document.getElementById('form-message').value.trim();
    const botcheck = document.getElementById('form-botcheck');
    submitBtn.disabled = true;
    submitBtn.textContent = t('sending');

    fetch('https://api.web3forms.com/submit', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({
        access_key: '01714c45-e823-41bb-b0db-cfddaa243b60',
        subject: 'Portfolio message from ' + name,
        from_name: name,
        name,
        email,
        message,
        botcheck: botcheck ? botcheck.checked : false
      })
    })
      .then(res => res.json().then(data => {
        if (!res.ok || !data.success) throw new Error(data.message || res.status);
      }))
      .then(() => {
        form.reset();
        fields.forEach(field => {
          field.classList.remove('touched');
          field.removeAttribute('aria-invalid');
        });
        showToast(t('sent'), false);
      })
      .catch(() => {
        showToast(t('failed'), true, 8000);
      })
      .finally(() => {
        submitBtn.disabled = false;
        submitBtn.innerHTML = originalText;
      });
  });

  let toastTimer = null;
  function showToast(message, isError = false, duration = 4000) {
    toastMessage.textContent = message;
    toast.className = 'toast-notification show';
    if (isError) toast.classList.add('error');
    toast.setAttribute('aria-hidden', 'false');

    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toast.classList.remove('show');
      toast.setAttribute('aria-hidden', 'true');
    }, duration);
  }
}

// "Go to top" button for phones: appears once the visitor has scrolled well down the page
function initToTop() {
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'to-top';
  btn.setAttribute('aria-label', STRINGS[LANG].toTop);
  btn.title = STRINGS[LANG].toTop;
  btn.innerHTML = '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" focusable="false"><path d="M12 19V5M5.5 11.5 12 5l6.5 6.5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  document.body.appendChild(btn);

  const mobile = window.matchMedia('(max-width: 760px)');
  let ticking = false;
  const update = () => {
    ticking = false;
    // Shown after about one and a half screens of scrolling, on phone-sized screens only
    const show = mobile.matches && window.scrollY > window.innerHeight * 1.5;
    btn.classList.toggle('is-shown', show);
    btn.tabIndex = show ? 0 : -1;
    btn.setAttribute('aria-hidden', String(!show));
  };
  window.addEventListener('scroll', () => {
    if (!ticking) { ticking = true; requestAnimationFrame(update); }
  }, { passive: true });
  mobile.addEventListener('change', update);
  update();

  btn.addEventListener('click', () => {
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' });
    // Move keyboard focus to the top too, without a second jump
    const target = document.querySelector('.brand');
    if (target) target.focus({ preventScroll: true });
  });
}
