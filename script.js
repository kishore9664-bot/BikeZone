/* =====================================================================
  BikeZone — script.js
  Core interactive behaviours for the public site
  ===================================================================== */

// Backend API base (override with `window.__BIKEZONE_API_BASE__` if needed)
const API_BASE = window.__BIKEZONE_API_BASE__ || 'http://127.0.0.1:5000';

document.addEventListener('DOMContentLoaded', () => {
  generateBikeData(300);
  generateSparePartsData(120);
  renderBikePage();
  renderSparePartsPage();
  renderBikeDetailsPage();
  renderSparePartDetailsPage();
  renderWishlistPage();
  initNavbar();
  initMobileMenu();
  initScrollTopButton();
  initFaqAccordion();
  initStatCounters();
  initGaugeCounters();
  initNewsletterForm();
  initAuthForms();
  initWishlistButtons();
  initAOSFallback();
  updateWishlistBadges();
  updateCartBadges();
  renderCartPage();
  initThemeToggle();
  initAiAgent();
});

function getStoredTheme() {
  return localStorage.getItem('bikezone_theme') || 'dark';
}

function applyTheme(theme) {
  const isLight = theme === 'light';
  document.documentElement.classList.toggle('light-mode', isLight);
  document.documentElement.classList.toggle('dark-mode', !isLight);
  localStorage.setItem('bikezone_theme', theme);
  const button = document.getElementById('themeToggleButton');
  if (button) {
    const icon = button.querySelector('i');
    if (icon) {
      icon.classList.toggle('fa-sun', isLight);
      icon.classList.toggle('fa-moon', !isLight);
      icon.style.transform = isLight ? 'rotate(-10deg)' : 'rotate(10deg)';
    }
    button.setAttribute('aria-label', isLight ? 'Switch to dark theme' : 'Switch to light theme');
  }
  const menuLink = document.getElementById('toggleDarkMode');
  if (menuLink) menuLink.textContent = isLight ? 'Dark Mode' : 'Light Mode';
}

function toggleTheme() {
  const current = document.documentElement.classList.contains('light-mode') ? 'light' : 'dark';
  applyTheme(current === 'light' ? 'dark' : 'light');
}

function initThemeToggle() {
  applyTheme(getStoredTheme());
  const button = document.getElementById('themeToggleButton');
  if (button) button.addEventListener('click', toggleTheme);
  const menuLink = document.getElementById('toggleDarkMode');
  if (menuLink) {
    menuLink.addEventListener('click', (ev) => {
      ev.preventDefault();
      toggleTheme();
    });
  }
}

function initAiAgent() {
  const openBtn = document.getElementById('openAiAgentBtn');
  const fixedBtn = document.getElementById('openAiFixedBtn');
  const popup = document.getElementById('aiAgentPopup');
  const closeBtn = document.getElementById('closeAiPopup');
  const queryBtn = document.getElementById('aiQueryBtn');
  const queryInput = document.getElementById('aiQueryInput');
  const responseBox = document.getElementById('aiAgentResponse');

  function togglePopup() {
    if (!popup) return;
    popup.classList.toggle('d-none');
    popup.setAttribute('aria-hidden', popup.classList.contains('d-none') ? 'true' : 'false');
  }

  function appendChatMessage(role, text) {
    if (!responseBox) return null;
    const message = document.createElement('div');
    message.className = `ai-message ${role === 'user' ? 'user' : 'assistant'}`;
    message.innerHTML = `
      <div class="ai-message-label">${role === 'user' ? 'You' : 'BikeZone AI'}</div>
      <div class="ai-message-content">${text}</div>
    `;
    responseBox.appendChild(message);
    responseBox.scrollTop = responseBox.scrollHeight;
    return message;
  }

  function setStarterState() {
    if (!responseBox) return;
    if (responseBox.children.length) return;
    appendChatMessage('assistant', 'Ready to help. Ask a bike question below.');
  }

  function findBestBikeMatch(query) {
    const normalized = query.toLowerCase();
    return bikeData.find((bike) => {
      const haystack = `${bike.brand} ${bike.model} ${bike.category}`.toLowerCase();
      return haystack.includes(normalized) || normalized.includes(bike.brand.toLowerCase()) || normalized.includes(bike.model.toLowerCase());
    });
  }

  function buildLocalAiReply(query) {
    const normalized = query.toLowerCase();
    const bikeMatch = findBestBikeMatch(query);
    const matchingParts = sparePartsData.filter((part) => {
      const haystack = `${part.name} ${part.category} ${part.compatibility}`.toLowerCase();
      return haystack.includes(normalized);
    }).slice(0, 2);

    if (/long ride|long rides|tour|highway|distance|road trip/i.test(normalized)) {
      return `For long rides, the Royal Enfield Classic 350 is a very comfortable touring pick, while the KTM Duke 390 offers sharper performance if you want a sportier ride. For a less tiring city-to-highway mix, the Classic 350 is usually the safer long-distance recommendation.`;
    }

    if (/city|commute|daily|office|urban/i.test(normalized)) {
      return `For daily city commuting, the Honda Activa or Bajaj Pulsar are practical starts, depending on whether you prefer a scooter or a more versatile commuter bike. The Ather 450X is also a strong electric option if your priority is low running costs.`;
    }

    if (/loan|emi|finance|budget|afford|monthly/i.test(normalized)) {
      return `For a budget-friendly EMI plan, compare bikes in the ₹1.5L–₹3L range and choose one with higher mileage. A good starting point is the Bajaj Pulsar 150 or Honda Activa, both of which are strong value-for-money options. Use the EMI calculator page to get a monthly estimate based on your down payment and tenure.`;
    }

    if (bikeMatch) {
      return `Based on BikeZone inventory, <strong>${bikeMatch.model}</strong> from ${bikeMatch.brand} is a strong fit for your search. It is priced around ₹${bikeMatch.price.toLocaleString('en-IN')} and offers ${bikeMatch.engine} with ${bikeMatch.mileage}. You can compare it with other models in the bikes section or open the product details for full specs.`;
    }

    if (matchingParts.length) {
      return `The most relevant spare part match found in BikeZone is <strong>${matchingParts[0].name}</strong> (${matchingParts[0].category}) at ₹${matchingParts[0].price.toLocaleString('en-IN')}. It is designed for broad motorcycle compatibility and is available through the spare parts catalog.`;
    }

    if (/best|popular|top|recommended|recommend/i.test(normalized)) {
      return `If you want a balanced start, BikeZone usually highlights the Classic 350 for retro riding comfort, the Duke 390 for sporty performance, and the Ather 450X for electric commuting. Use the compare page to decide based on your budget and riding style.`;
    }

    if (/royal enfield|classic|cruiser/i.test(normalized)) {
      return `A Royal Enfield Classic 350 is a popular cruiser choice for riders who want comfort, classic styling, and dependable long-distance road presence. It usually fits well if you value retro appeal and easy highway touring.`;
    }

    if (/ktm|duke|sports/i.test(normalized)) {
      return `A KTM Duke is a strong sports-bike pick if you want aggressive styling, sharp handling, and a punchy ride. It is best suited for riders who prefer performance-first motorcycles.`;
    }

    if (/ather|electric|scooter/i.test(normalized)) {
      return `Ather electric scooters are a smart choice for urban riders who want lower running costs, smooth acceleration, and modern digital features. The Ather 450X is a strong example in the BikeZone catalog.`;
    }

    return `BikeZone can help with bike recommendations, pricing, specs, and EMI guidance. Try asking for a brand, model, budget, or loan-related question and the assistant will answer directly in this panel.`;
  }

  async function fetchAiAnswer(query, source) {
    const safeSource = source || 'BikeZone AI';
    const directKey = safeSource === 'Gemini'
      ? window.__BIKEZONE_GEMINI_KEY__
      : safeSource === 'Copilot'
        ? window.__BIKEZONE_OPENAI_KEY__
        : '';

    if (directKey) {
      try {
        if (safeSource === 'Gemini') {
          const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${encodeURIComponent(directKey)}`;
          const response = await fetch(endpoint, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              contents: [{ parts: [{ text: `Answer this bike-shopping question in a concise, helpful way: ${query}` }] }]
            })
          });
          const payload = await response.json();
          const text = payload?.candidates?.[0]?.content?.parts?.[0]?.text;
          if (text) return text;
        }

        if (safeSource === 'Copilot') {
          const response = await fetch('https://api.openai.com/v1/chat/completions', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'Authorization': `Bearer ${directKey}`
            },
            body: JSON.stringify({
              model: 'gpt-4o-mini',
              messages: [
                { role: 'system', content: 'You are BikeZone AI helping riders shop for bikes and parts.' },
                { role: 'user', content: query }
              ],
              temperature: 0.4
            })
          });
          const payload = await response.json();
          const text = payload?.choices?.[0]?.message?.content;
          if (text) return text;
        }
      } catch (error) {
        console.warn('Direct provider request failed, trying proxy fallback:', error);
      }
    }

    try {
      const response = await fetch(`${API_BASE}/php/ai_proxy.php`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query, source: safeSource })
      });

      const payload = await response.json();
      if (payload?.answer) {
        return payload.answer;
      }
    } catch (error) {
      console.warn('BikeZone AI proxy request failed, falling back to local knowledge:', error);
    }

    return buildLocalAiReply(query);
  }

  if (openBtn) openBtn.addEventListener('click', togglePopup);
  if (fixedBtn) fixedBtn.addEventListener('click', togglePopup);
  if (closeBtn) closeBtn.addEventListener('click', togglePopup);

  const serviceButtons = document.querySelectorAll('.ai-service-btn');
  let currentSource = 'BikeZone AI';

  serviceButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      serviceButtons.forEach((button) => button.classList.remove('active'));
      btn.classList.add('active');
      currentSource = btn.getAttribute('data-source') || 'BikeZone AI';
      if (responseBox) {
        appendChatMessage('assistant', `Switched to ${currentSource}. Ask your bike question in the panel below.`);
      }
    });
  });

  const submitQuestion = async () => {
    const query = queryInput.value.trim();
    if (!query || !responseBox) return;

    appendChatMessage('user', query);
    const loadingMessage = appendChatMessage('assistant', 'Answering...');
    queryInput.value = '';

    const answer = await fetchAiAnswer(query, currentSource);
    if (loadingMessage) {
      loadingMessage.querySelector('.ai-message-content').innerHTML = `<strong>${currentSource}:</strong> ${answer}`;
    }
  };

  setStarterState();

  if (queryBtn && queryInput && responseBox) {
    queryBtn.addEventListener('click', submitQuestion);
    queryInput.addEventListener('keydown', (event) => {
      if (event.key === 'Enter') {
        event.preventDefault();
        submitQuestion();
      }
    });
  }
}

/* ---------- Sticky navbar shrink on scroll ---------- */
function initNavbar() {
  const navbar = document.querySelector('.navbar');
  if (!navbar) return;
  window.addEventListener('scroll', () => {
    navbar.classList.toggle('scrolled', window.scrollY > 40);
  });
}

/* ---------- Mobile hamburger menu ---------- */
function initMobileMenu() {
  const toggle = document.querySelector('.nav-toggle');
  const links = document.querySelector('.nav-links');
  if (!toggle || !links) return;
  toggle.addEventListener('click', () => {
    links.classList.toggle('mobile-open');
    const icon = toggle.querySelector('i');
    if (icon) {
      icon.classList.toggle('fa-bars');
      icon.classList.toggle('fa-xmark');
    }
  });
}

/* ---------- Scroll-to-top floating button ---------- */
function initScrollTopButton() {
  const btn = document.querySelector('.scroll-top-btn');
  if (!btn) return;
  window.addEventListener('scroll', () => {
    btn.classList.toggle('show', window.scrollY > 500);
  });
  btn.addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));
}

/* ---------- FAQ accordion ---------- */
function initFaqAccordion() {
  document.querySelectorAll('.faq-question').forEach((question) => {
    question.addEventListener('click', () => {
      const item = question.closest('.faq-item');
      const wasOpen = item.classList.contains('open');
      item.parentElement.querySelectorAll('.faq-item').forEach((el) => el.classList.remove('open'));
      if (!wasOpen) item.classList.add('open');
    });
  });
}

/* ---------- Animated number counters (Statistics section) ---------- */
function animateCount(el, target, suffix = '', duration = 1600) {
  const start = 0;
  const startTime = performance.now();
  function tick(now) {
    const progress = Math.min((now - startTime) / duration, 1);
    const eased = 1 - Math.pow(1 - progress, 3);
    const value = Math.floor(start + (target - start) * eased);
    el.textContent = value.toLocaleString() + suffix;
    if (progress < 1) requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);
}

function initStatCounters() {
  const statEls = document.querySelectorAll('[data-count]');
  if (!statEls.length) return;
  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        const el = entry.target;
        const target = parseInt(el.dataset.count, 10) || 0;
        const suffix = el.dataset.suffix || '';
        animateCount(el, target, suffix);
        observer.unobserve(el);
      }
    });
  }, { threshold: 0.4 });
  statEls.forEach((el) => observer.observe(el));
}

/* ---------- Hero gauge-strip counters ---------- */
function initGaugeCounters() {
  const gaugeEls = document.querySelectorAll('.gauge-value[data-count]');
  if (!gaugeEls.length) return;
  gaugeEls.forEach((el) => {
    const target = parseInt(el.dataset.count, 10) || 0;
    const suffix = el.dataset.suffix || '';
    setTimeout(() => animateCount(el, target, suffix, 1200), 300);
  });
}

/* ---------- Newsletter form (front-end demo validation) ---------- */
function initNewsletterForm() {
  const form = document.querySelector('.newsletter-form');
  if (!form) return;
  const messageEl = document.createElement('p');
  messageEl.className = 'newsletter-message';
  messageEl.style.marginTop = '16px';
  messageEl.style.fontSize = '0.95rem';
  messageEl.style.color = 'var(--text-main)';
  messageEl.setAttribute('aria-live', 'polite');
  form.after(messageEl);

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const input = form.querySelector('input[type="email"]');
    const btn = form.querySelector('button');
    const email = input.value.trim();

    if (!email || !input.checkValidity()) {
      input.style.borderColor = 'var(--accent-red)';
      messageEl.textContent = 'Please enter a valid email address.';
      messageEl.style.color = 'var(--accent-red)';
      return;
    }

    input.style.borderColor = '';
    btn.disabled = true;
    const originalText = btn.textContent;
    btn.textContent = 'Sending...';

    try {
      const response = await fetch(`${API_BASE}/php/newsletter.php`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email })
      });
      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || 'Unable to send newsletter email.');
      }

      messageEl.textContent = data.message || 'Subscription confirmed. A welcome email has been sent.';
      messageEl.style.color = 'var(--accent-gold)';
      input.value = '';
      btn.textContent = 'Subscribed!';
      setTimeout(() => {
        btn.textContent = originalText;
        messageEl.textContent = '';
      }, 5000);
    } catch (error) {
      messageEl.textContent = error.message;
      messageEl.style.color = 'var(--accent-red)';
      btn.textContent = originalText;
    } finally {
      btn.disabled = false;
    }
  });
}

function getUsers() {
  const stored = localStorage.getItem('bikezone_users');
  if (!stored) return [];
  try { return JSON.parse(stored); } catch (error) { return []; }
}

function setUsers(users) {
  localStorage.setItem('bikezone_users', JSON.stringify(users));
}

function hashPassword(password) {
  return btoa(password);
}

function findUserByEmail(email) {
  return getUsers().find((user) => user.email === email.toLowerCase());
}

function saveCurrentUser(user) {
  localStorage.setItem('bikezone_current_user', JSON.stringify(user));
}

function initAuthForms() {
  const registerForm = document.getElementById('registerForm');
  if (registerForm) registerForm.addEventListener('submit', handleRegisterSubmit);

  const loginForm = document.getElementById('loginForm');
  if (loginForm) loginForm.addEventListener('submit', handleLoginSubmit);

  const forgotForm = document.getElementById('forgotForm');
  if (forgotForm) forgotForm.addEventListener('submit', handleForgotSubmit);

  document.querySelectorAll('[data-provider]').forEach((btn) => {
    btn.addEventListener('click', handleSocialAuth);
  });
}

// attach OTP input handlers if present on page
function initOtpFieldHandlers() {
  // Register page OTP
  const regVerify = document.getElementById('regVerifyOtpBtn');
  const regResend = document.getElementById('regResendOtpBtn');
  if (regVerify) {
    regVerify.addEventListener('click', async () => {
      const otp = document.getElementById('regOtpInput').value.trim();
      const current = JSON.parse(localStorage.getItem('bikezone_current_user') || 'null');
      if (!otp) return alert('Enter the OTP.');
      let payload = { otp };
      if (current && current.userId) payload.userId = current.userId; else if (current && current.email) payload.email = current.email;
      try {
        const resp = await fetch(`${API_BASE}/php/verify_otp.php`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
        const data = await resp.json();
        if (!resp.ok || !data.success) return alert(data.message || 'Verification failed');
        alert(data.message || 'Verified. You can sign in now.');
        window.location.href = 'login.html';
      } catch (err) {
        alert('Verification service unavailable.');
      }
    });
  }
  if (regResend) {
    regResend.addEventListener('click', async () => {
      const current = JSON.parse(localStorage.getItem('bikezone_current_user') || 'null');
      if (!current) return alert('No pending user found. Please create an account first to receive an OTP.');
      const payload = {};
      if (current.userId) payload.userId = current.userId; else payload.email = current.email;
      regResend.disabled = true; regResend.textContent = 'Sending...';
      try {
        const resp = await fetch(`${API_BASE}/php/resend_otp.php`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
        const data = await resp.json();
        if (!resp.ok || !data.success) { alert(data.message || 'Unable to resend OTP'); regResend.disabled = false; regResend.textContent = 'Resend'; return; }
        alert(data.message || 'OTP resent');
        // simple cooldown
        let c = 60; regResend.textContent = `Resend (${c}s)`;
        const t = setInterval(() => { c -= 1; if (c<=0) { clearInterval(t); regResend.disabled = false; regResend.textContent = 'Resend'; } else regResend.textContent = `Resend (${c}s)`; }, 1000);
      } catch (err) { alert('Unable to contact server'); regResend.disabled = false; regResend.textContent = 'Resend'; }
    });
  }

  // Login page OTP
  const loginVerify = document.getElementById('loginVerifyOtpBtn');
  const loginGetOtp = document.getElementById('loginGetOtpBtn');
  const loginOtpMsg = document.getElementById('loginOtpMsg');

  const showLoginOtpMessage = (message, isError = true) => {
    if (!loginOtpMsg) return;
    loginOtpMsg.textContent = message;
    loginOtpMsg.classList.toggle('text-danger', isError);
    loginOtpMsg.classList.toggle('text-success', !isError);
  };

  if (loginVerify) {
    loginVerify.addEventListener('click', async () => {
      const otp = document.getElementById('loginOtpInput').value.trim();
      const email = document.getElementById('loginEmail')?.value.trim().toLowerCase();
      const password = document.getElementById('loginPassword')?.value || '';
      if (!email) {
        showLoginOtpMessage('Enter your email address first.');
        return;
      }
      if (!otp) {
        showLoginOtpMessage('Enter the OTP.');
        return;
      }
      try {
        const resp = await fetch(`${API_BASE}/php/verify_otp.php`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email, otp })
        });
        const data = await resp.json();
        if (!resp.ok || !data.success) {
          showLoginOtpMessage(data.message || 'Verification failed.');
          return;
        }
        showLoginOtpMessage(data.message || 'OTP verified. Signing you in...', false);
        if (email && password) {
          const loginResp = await fetch(`${API_BASE}/php/login.php`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email, password })
          });
          const loginData = await loginResp.json();
          if (loginResp.ok && loginData.success) {
            saveCurrentUser(loginData.user || { email });
            window.location.href = 'bikes.html';
            return;
          }
          showLoginOtpMessage(loginData.message || 'Login failed after OTP verification. Please try again.');
          return;
        }
        showLoginOtpMessage('OTP verified. Please sign in again to continue.', false);
      } catch (err) {
        showLoginOtpMessage('Verification service unavailable.');
      }
    });
  }
  if (loginGetOtp) {
    loginGetOtp.addEventListener('click', async () => {
      const email = document.getElementById('loginEmail')?.value.trim().toLowerCase();
      const password = document.getElementById('loginPassword')?.value || '';
      if (!email || !password) {
        showLoginOtpMessage('Please enter your email and password before requesting an OTP.');
        return;
      }
      loginGetOtp.disabled = true;
      loginGetOtp.textContent = 'Sending...';
      showLoginOtpMessage('Requesting OTP...', false);
      try {
        const resp = await fetch(`${API_BASE}/php/send_login_otp.php`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email, password })
        });
        const data = await resp.json();
        if (!resp.ok || !data.success) {
          showLoginOtpMessage(data.message || 'Unable to send OTP.');
          loginGetOtp.disabled = false;
          loginGetOtp.textContent = 'Get OTP';
          return;
        }
        showLoginOtpMessage(data.message || 'OTP sent. Check your email and enter the code here.', false);
        loginGetOtp.textContent = 'Sent';
        setTimeout(() => {
          loginGetOtp.disabled = false;
          loginGetOtp.textContent = 'Get OTP';
        }, 10000);
      } catch (err) {
        showLoginOtpMessage('Unable to contact server.');
        loginGetOtp.disabled = false;
        loginGetOtp.textContent = 'Get OTP';
      }
    });
  }
}

// initialize OTP handlers after DOM ready
document.addEventListener('DOMContentLoaded', initOtpFieldHandlers);

function handleSocialAuth(e) {
  e.preventDefault();
  const provider = e.currentTarget.dataset.provider;
  let url = '';
  if (provider === 'google') {
    url = 'https://accounts.google.com/signin/v2/identifier';
  } else if (provider === 'facebook') {
    url = 'https://www.facebook.com/login.php';
  }
  if (url) {
    window.open(url, '_blank');
  }
}

async function handleRegisterSubmit(e) {
  e.preventDefault();
  const form = e.target;
  const fullName = document.getElementById('fullName')?.value.trim();
  const phone = document.getElementById('phone')?.value.trim();
  const email = document.getElementById('regEmail')?.value.trim().toLowerCase();
  const password = document.getElementById('regPassword')?.value || '';
  const confirmPassword = document.getElementById('confirmPassword')?.value || '';
  const agreeTerms = document.getElementById('agreeTerms')?.checked;
  const msgEl = document.getElementById('registerMessage') || createFormMessage(form);

  if (!fullName || fullName.length < 2 || !phone || !email || !password || !confirmPassword || !agreeTerms) {
    msgEl.textContent = 'Please fill in all required fields and agree to the terms.';
    msgEl.style.color = 'var(--accent-red)';
    form.classList.add('was-validated');
    return;
  }

  if (password !== confirmPassword) {
    msgEl.textContent = 'Passwords do not match.';
    msgEl.style.color = 'var(--accent-red)';
    return;
  }

  if (!document.getElementById('regEmail').checkValidity()) {
    msgEl.textContent = 'Please enter a valid email address.';
    msgEl.style.color = 'var(--accent-red)';
    return;
  }

  if (findUserByEmail(email)) {
    msgEl.textContent = 'An account with this email already exists. Please sign in instead.';
    msgEl.style.color = 'var(--accent-red)';
    return;
  }

  try {
    const response = await fetch(`${API_BASE}/php/register.php`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ fullName, phone, email, password, confirmPassword })
    });
    const data = await response.json();
    if (!response.ok || !data.success) {
      msgEl.textContent = data.message || 'Unable to create account. Please try again later.';
      msgEl.style.color = 'var(--accent-red)';
      return;
    }

    // if backend requires email verification via OTP, show OTP input
    if (data.verify_required) {
      saveCurrentUser(data.user || { email, fullName, phone });
      showOtpForm(data.user.userId, data.user.email, msgEl);
      return;
    }

    saveCurrentUser(data.user || { email, fullName, phone });
    msgEl.textContent = data.message || 'Account created successfully. Redirecting to login...';
    msgEl.style.color = 'var(--accent-gold)';
    setTimeout(() => { window.location.href = 'login.html'; }, 2200);
  } catch (error) {
    const users = getUsers();
    const user = {
      userId: `user-${Date.now()}`,
      fullName,
      email,
      phone,
      passwordHash: hashPassword(password),
      isVerified: false,
      createdAt: new Date().toISOString()
    };
    users.push(user);
    setUsers(users);
    saveCurrentUser(user);
    msgEl.textContent = 'Account created locally. Your mail client will open to send the confirmation message.';
    msgEl.style.color = 'var(--accent-gold)';

    const mailSubject = `Welcome to BikeZone, ${fullName}!`;
    const mailBody = `Hi ${fullName},%0D%0A%0D%0AYour BikeZone account has been created successfully with this email address.%0D%0A%0D%0AFull Name: ${encodeURIComponent(fullName)}%0D%0AEmail: ${encodeURIComponent(email)}%0D%0APhone: ${encodeURIComponent(phone)}%0D%0A%0D%0AThanks for joining BikeZone!%0D%0A%0D%0A-Team BikeZone`;
    window.location.href = `mailto:${encodeURIComponent(email)}?subject=${encodeURIComponent(mailSubject)}&body=${mailBody}`;
    setTimeout(() => { form.reset(); window.location.href = 'login.html'; }, 2200);
  }
}

function createFormMessage(form) {
  const msgEl = document.createElement('p');
  msgEl.id = form.id === 'registerForm' ? 'registerMessage' : 'loginMessage';
  msgEl.style.marginTop = '16px';
  msgEl.style.fontSize = '0.95rem';
  form.appendChild(msgEl);
  return msgEl;
}

// show a simple OTP input UI after registration
function showOtpForm(userId, email, msgEl) {
  const form = document.getElementById('registerForm');
  if (!form) return;
  form.style.display = 'none';

  const container = document.createElement('div');
  container.className = 'glass p-4';
  container.id = 'otpContainer';
  container.innerHTML = `
    <h3 class="section-title">Verify your email</h3>
    <p class="section-subtitle">An OTP was sent to <strong>${email}</strong>. Enter it below to complete your registration.</p>
    <div class="form-control-group">
      <label for="otpInput">One-Time Password (OTP)</label>
      <input type="text" id="otpInput" placeholder="Enter 6-digit code" maxlength="6" />
    </div>
    <div style="display:flex;gap:8px;margin-top:12px;">
      <button id="verifyOtpBtn" class="btn btn-primary">Verify</button>
      <button id="resendOtpBtn" class="btn btn-outline">Resend</button>
      <button id="cancelOtpBtn" class="btn btn-outline">Cancel</button>
    </div>
  `;

  form.parentElement.appendChild(container);

  const verifyBtn = document.getElementById('verifyOtpBtn');
  const cancelBtn = document.getElementById('cancelOtpBtn');
  verifyBtn.addEventListener('click', async () => {
    const otp = document.getElementById('otpInput').value.trim();
    if (!otp) {
      msgEl.textContent = 'Please enter the OTP sent to your email.';
      msgEl.style.color = 'var(--accent-red)';
      return;
    }
    msgEl.textContent = '';
    try {
      const resp = await fetch(`${API_BASE}/php/verify_otp.php`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId, otp })
      });
      const data = await resp.json();
      if (!resp.ok || !data.success) {
        msgEl.textContent = data.message || 'OTP verification failed.';
        msgEl.style.color = 'var(--accent-red)';
        return;
      }
      msgEl.textContent = data.message || 'Verified successfully! Redirecting to login...';
      msgEl.style.color = 'var(--accent-gold)';
      setTimeout(() => { window.location.href = 'login.html'; }, 1800);
    } catch (err) {
      msgEl.textContent = 'Verification service unavailable. Please try again later.';
      msgEl.style.color = 'var(--accent-red)';
    }
  });
  const resendBtn = document.getElementById('resendOtpBtn');
  if (resendBtn) {
    resendBtn.addEventListener('click', async () => {
      resendBtn.disabled = true;
      resendBtn.textContent = 'Sending...';
      try {
        const resp = await fetch(`${API_BASE}/php/resend_otp.php`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ userId })
        });
        const data = await resp.json();
        if (!resp.ok || !data.success) {
          msgEl.textContent = data.message || 'Unable to resend OTP.';
          msgEl.style.color = 'var(--accent-red)';
          resendBtn.disabled = false;
          resendBtn.textContent = 'Resend';
          return;
        }
        msgEl.textContent = data.message || 'OTP resent. Check your email.';
        msgEl.style.color = 'var(--accent-gold)';
        // disable resend for 60s
        let countdown = 60;
        resendBtn.textContent = `Resend (${countdown}s)`;
        const timer = setInterval(() => {
          countdown -= 1;
          if (countdown <= 0) {
            clearInterval(timer);
            resendBtn.disabled = false;
            resendBtn.textContent = 'Resend';
            return;
          }
          resendBtn.textContent = `Resend (${countdown}s)`;
        }, 1000);
      } catch (err) {
        msgEl.textContent = 'Unable to contact server. Try again later.';
        msgEl.style.color = 'var(--accent-red)';
        resendBtn.disabled = false;
        resendBtn.textContent = 'Resend';
      }
    });
  }
  cancelBtn.addEventListener('click', () => {
    const otpCont = document.getElementById('otpContainer');
    if (otpCont) otpCont.remove();
    form.style.display = '';
  });
}

async function handleLoginSubmit(e) {
  e.preventDefault();
  const form = e.target;
  const email = document.getElementById('loginEmail')?.value.trim().toLowerCase();
  const password = document.getElementById('loginPassword')?.value || '';
  const msgEl = document.getElementById('loginMessage') || createFormMessage(form);

  if (!email || !password) {
    msgEl.textContent = 'Please enter both your email and password.';
    msgEl.style.color = 'var(--accent-red)';
    form.classList.add('was-validated');
    return;
  }

  try {
    const response = await fetch(`${API_BASE}/php/login.php`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password })
    });
    const data = await response.json();
    if (!response.ok || !data.success) {
      msgEl.textContent = data.message || 'Invalid email or password. Please try again.';
      msgEl.style.color = 'var(--accent-red)';
      return;
    }
    saveCurrentUser(data.user || { email });
    msgEl.textContent = 'Login successful! Redirecting...';
    msgEl.style.color = 'var(--accent-gold)';
    setTimeout(() => { window.location.href = 'bikes.html'; }, 1200);
  } catch (error) {
    const user = findUserByEmail(email);
    if (!user || user.passwordHash !== hashPassword(password)) {
      msgEl.textContent = 'Invalid email or password. Please try again.';
      msgEl.style.color = 'var(--accent-red)';
      return;
    }
    saveCurrentUser(user);
    msgEl.textContent = 'Login successful! Redirecting...';
    msgEl.style.color = 'var(--accent-gold)';
    setTimeout(() => { window.location.href = 'bikes.html'; }, 1200);
  }
}

function handleForgotSubmit(e) {
  e.preventDefault();
  const form = e.target;
  const emailField = document.getElementById('resetEmail');
  const email = emailField?.value.trim().toLowerCase();
  const msgEl = document.getElementById('resetSuccessMsg');
  if (!email || !emailField.checkValidity()) {
    msgEl.textContent = 'Please enter a valid email address.';
    msgEl.classList.remove('text-gold');
    msgEl.classList.add('text-danger');
    msgEl.classList.remove('d-none');
    return;
  }
  const user = findUserByEmail(email);
  if (!user) {
    msgEl.textContent = 'No account found with that email address.';
    msgEl.classList.remove('text-gold');
    msgEl.classList.add('text-danger');
    msgEl.classList.remove('d-none');
    return;
  }

  const mailSubject = 'BikeZone Password Reset';
  const mailBody = `Hi ${user.fullName},%0D%0A%0D%0APlease use this message as a placeholder for your password reset link. If this were a live server, we would send a secure reset link to your account.%0D%0A%0D%0A-Team BikeZone`;
  window.location.href = `mailto:${encodeURIComponent(email)}?subject=${encodeURIComponent(mailSubject)}&body=${mailBody}`;

  msgEl.textContent = 'A reset email draft has been opened for you.';
  msgEl.classList.remove('text-danger');
  msgEl.classList.add('text-gold');
  msgEl.classList.remove('d-none');
  form.reset();
}

/* ---------- Wishlist management ---------- */
function initWishlistButtons() {
  document.querySelectorAll('[data-wishlist-id]').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.preventDefault();
      const itemId = btn.dataset.wishlistId;
      if (!itemId) return;
      toggleWishlistItem(itemId);
    });
  });
}

function getWishlist() {
  const stored = localStorage.getItem('bikezone_wishlist');
  if (!stored) return [];
  try {
    const parsed = JSON.parse(stored);
    return Array.isArray(parsed) ? parsed : [];
  } catch (error) {
    return [];
  }
}

function setWishlist(list) {
  localStorage.setItem('bikezone_wishlist', JSON.stringify(list));
  updateWishlistBadges();
  renderWishlistPage();
}

function resolveWishlistItem(itemId) {
  if (itemId.startsWith('part-')) {
    const sku = itemId.replace('part-', '');
    return getSparePartBySku(sku);
  }

  if (itemId.startsWith('bike-')) {
    return getBikeById(itemId);
  }

  const featuredItems = {
    'classic-350': {
      id: 'classic-350',
      brand: 'Royal Enfield',
      category: 'Cruiser',
      model: 'Classic 350',
      image: 'https://placehold.co/400x300/2b0812/e8b84b?text=Classic+350',
      price: 199000,
      oldPrice: 215000
    },
    'duke-390': {
      id: 'duke-390',
      brand: 'KTM',
      category: 'Sports',
      model: 'Duke 390',
      image: 'https://placehold.co/400x300/2b0812/e8b84b?text=Duke+390',
      price: 305000,
      oldPrice: 320000
    },
    'ather-450x': {
      id: 'ather-450x',
      brand: 'Ather',
      category: 'Electric',
      model: 'Ather 450X',
      image: 'https://placehold.co/400x300/2b0812/e8b84b?text=Ather+450X',
      price: 145000,
      oldPrice: 155000
    },
    'apache-rtr-310': {
      id: 'apache-rtr-310',
      brand: 'TVS',
      category: 'Sports',
      model: 'Apache RTR 310',
      image: 'https://placehold.co/400x300/2b0812/e8b84b?text=Apache+RTR+310',
      price: 275000,
      oldPrice: 300000
    }
  };

  return featuredItems[itemId] || null;
}

function toggleWishlistItem(itemId) {
  const list = getWishlist();
  const index = list.indexOf(itemId);
  if (index > -1) {
    list.splice(index, 1);
  } else {
    list.push(itemId);
  }
  setWishlist(list);
  updateWishlistStatus();
}

function updateWishlistBadges() {
  const total = getWishlist().length;
  document.querySelectorAll('a[aria-label="Wishlist"] .nav-badge').forEach((badge) => {
    badge.textContent = total;
  });
  const wishlistCountText = document.getElementById('wishlistCountText');
  if (wishlistCountText) {
    wishlistCountText.textContent = `${total} item${total === 1 ? '' : 's'} saved`;
  }
  const navWishlistCount = document.getElementById('navWishlistCount');
  if (navWishlistCount) navWishlistCount.textContent = total;
}

function updateWishlistStatus() {
  const list = getWishlist();
  document.querySelectorAll('[data-wishlist-id]').forEach((btn) => {
    const itemId = btn.dataset.wishlistId;
    const active = itemId && list.includes(itemId);
    btn.classList.toggle('active', active);
    const icon = btn.querySelector('i');
    if (icon) {
      icon.classList.toggle('fa-solid', active);
      icon.classList.toggle('fa-regular', !active);
    }
    const textSpan = btn.querySelector('.wishlist-text');
    if (textSpan) {
      textSpan.textContent = active ? ' Remove' : ' Wishlist';
    }
  });
}

/* ---------- Cart management ---------- */
function getCart() {
  const stored = localStorage.getItem('bikezone_cart');
  if (!stored) return [];
  try {
    const parsed = JSON.parse(stored);
    return Array.isArray(parsed) ? parsed : [];
  } catch (error) {
    return [];
  }
}

function setCart(items) {
  localStorage.setItem('bikezone_cart', JSON.stringify(items));
  updateCartBadges();
  renderCartPage();
}

function addSparePartToCart(sku) {
  const part = getSparePartBySku(sku);
  if (!part) return;
  const cart = getCart();
  const existing = cart.find((item) => item.sku === sku);
  if (existing) {
    existing.quantity += 1;
  } else {
    cart.push({
      sku: part.sku,
      name: part.name,
      category: part.category,
      price: part.price,
      image: part.image,
      quantity: 1
    });
  }
  setCart(cart);
}

function removeCartItem(sku) {
  setCart(getCart().filter((item) => item.sku !== sku));
}

function changeQty(btn, delta) {
  const item = btn.closest('.cart-item');
  const sku = item?.dataset.sku;
  if (!sku) return;
  const cart = getCart();
  const currentItem = cart.find((entry) => entry.sku === sku);
  if (!currentItem) return;
  currentItem.quantity = Math.max(0, currentItem.quantity + delta);
  if (currentItem.quantity === 0) {
    setCart(cart.filter((entry) => entry.sku !== sku));
    return;
  }
  setCart(cart);
}

function updateCartBadges() {
  const total = getCart().reduce((sum, item) => sum + item.quantity, 0);
  document.querySelectorAll('a[aria-label="Cart"] .nav-badge').forEach((badge) => {
    badge.textContent = total;
  });
}

function updateCartSummary() {
  let subtotal = 0;
  document.querySelectorAll('.cart-item').forEach((item) => {
    subtotal += parseFloat(item.dataset.price || '0') * parseInt(item.dataset.qty || '1', 10);
  });
  const tax = Math.round(subtotal * 0.18);
  const shipping = subtotal > 0 ? 99 : 0;
  const subtotalEl = document.getElementById('sumSubtotal');
  const taxEl = document.getElementById('sumTax');
  const totalEl = document.getElementById('sumTotal');
  if (subtotalEl) subtotalEl.textContent = '₹' + subtotal.toLocaleString('en-IN');
  if (taxEl) taxEl.textContent = '₹' + tax.toLocaleString('en-IN');
  if (totalEl) totalEl.textContent = '₹' + (subtotal + tax + shipping).toLocaleString('en-IN');
}

function renderCartPage() {
  const itemsContainer = document.getElementById('cartItems');
  if (!itemsContainer) return;
  const cartItems = getCart();
  if (!cartItems.length) {
    itemsContainer.innerHTML = `
      <div class="empty-cart glass">
        <i class="fa-solid fa-cart-shopping"></i>
        <h3>Your cart is empty</h3>
        <p>Add spare parts to see them here with their prices and totals.</p>
        <a href="spare-parts.html" class="btn btn-primary mt-3">Browse Spare Parts</a>
      </div>
    `;
    updateCartSummary();
    return;
  }

  itemsContainer.innerHTML = cartItems.map((item) => `
    <div class="cart-item glass" data-sku="${item.sku}" data-price="${item.price}" data-qty="${item.quantity}">
      <img src="${item.image}" alt="${item.name}">
      <div class="cart-item-info">
        <h6 class="mb-1">${item.name}</h6>
        <small class="text-muted">${item.category}</small>
        <div class="d-flex align-items-center gap-3 mt-2">
          <div class="qty-selector-sm">
            <button type="button" onclick="changeQty(this,-1)">−</button>
            <span class="qty-display">${item.quantity}</span>
            <button type="button" onclick="changeQty(this,1)">+</button>
          </div>
          <button class="remove-item-btn" onclick="removeCartItem('${item.sku}')"><i class="fa-solid fa-trash"></i> Remove</button>
        </div>
      </div>
      <div class="text-end">
        <span class="price-current item-subtotal">₹${(item.price * item.quantity).toLocaleString('en-IN')}</span>
      </div>
    </div>
  `).join('');
  updateCartSummary();
}

/* ---------- Lightweight AOS-style scroll reveal fallback ---------- */
function initAOSFallback() {
  if (typeof AOS !== 'undefined') {
    AOS.init({ duration: 800, once: true, offset: 60 });
    return;
  }
  const els = document.querySelectorAll('[data-aos]');
  if (!els.length) return;
  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add('aos-animate');
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.15 });
  els.forEach((el) => observer.observe(el));
}

/* ---------- Product data generation ---------- */
const bikeData = [];
const sparePartsData = [];
const bikesPerPage = 50;
let currentBikePage = 1;
let currentBikeFilters = { brand: '', category: '', price: '', search: '' };
const bikeTemplates = [
  { brand: 'Royal Enfield', category: 'Cruiser', model: 'Classic', engine: 349, mileage: 35, topSpeed: 115, abs: 'Dual-channel', seatHeight: 800, weight: 195, tank: 13.5 },
  { brand: 'KTM', category: 'Sports', model: 'Duke', engine: 390, mileage: 25, topSpeed: 167, abs: 'Dual-channel', seatHeight: 820, weight: 172, tank: 13.4 },
  { brand: 'TVS', category: 'Sports', model: 'Apache RTR', engine: 310, mileage: 28, topSpeed: 145, abs: 'Dual-channel', seatHeight: 810, weight: 170, tank: 12.4 },
  { brand: 'Ather', category: 'Electric', model: '450X', engine: 0, mileage: 116, topSpeed: 90, abs: 'Regenerative + ABS', seatHeight: 780, weight: 118, tank: 0 },
  { brand: 'Honda', category: 'Scooter', model: 'Activa', engine: 109, mileage: 47, topSpeed: 85, abs: 'Single-channel', seatHeight: 765, weight: 108, tank: 5.5 },
  { brand: 'Yamaha', category: 'Naked', model: 'MT', engine: 155, mileage: 45, topSpeed: 125, abs: 'Dual-channel', seatHeight: 810, weight: 138, tank: 10.4 },
  { brand: 'Bajaj', category: 'Commuter', model: 'Pulsar', engine: 150, mileage: 42, topSpeed: 115, abs: 'Single-channel', seatHeight: 800, weight: 145, tank: 14 },
  { brand: 'Ola Electric', category: 'Electric', model: 'S1', engine: 0, mileage: 120, topSpeed: 100, abs: 'Regenerative + ABS', seatHeight: 790, weight: 118, tank: 0 },
  { brand: 'Hero', category: 'Commuter', model: 'Xtreme', engine: 160, mileage: 47, topSpeed: 120, abs: 'Dual-channel', seatHeight: 805, weight: 153, tank: 12.5 },
  { brand: 'Suzuki', category: 'Touring', model: 'V-Strom', engine: 650, mileage: 28, topSpeed: 180, abs: 'Dual-channel', seatHeight: 835, weight: 213, tank: 20 },
  { brand: 'BMW', category: 'Adventure', model: 'GS', engine: 850, mileage: 24, topSpeed: 190, abs: 'Cornering ABS', seatHeight: 870, weight: 229, tank: 20 },
  { brand: 'Ducati', category: 'Sport', model: 'Panigale', engine: 950, mileage: 20, topSpeed: 280, abs: 'Racing ABS', seatHeight: 830, weight: 193, tank: 16 }
];
const bikeVariants = ['Standard', 'Premium', 'Tour', 'Race', 'Pro', 'Special'];
const brandInfo = {
  'Royal Enfield': 'Royal Enfield is known for its iconic cruisers and classic motorcycles, offering a blend of retro styling, thumping performance, and long-distance comfort.',
  'KTM': 'KTM delivers aggressive performance bikes and naked street monsters designed for riders seeking sharp handling, sporty power, and race-inspired style.',
  'TVS': 'TVS offers sporty commuters with strong value, agile handling, and efficient everyday performance for city and highway use.',
  'Ather': 'Ather is a premium electric mobility brand that focuses on smart scooters with advanced digital tech, fast charging, and long-range commuting.',
  'Honda': 'Honda builds reliable commuter and scooter models with smooth engines, practical features, and excellent fuel efficiency for daily riding.',
  'Yamaha': 'Yamaha produces fun and versatile motorcycles with modern styling, responsive engines, and standout naked and sport segments.',
  'Bajaj': 'Bajaj offers affordable performance bikes and commuter models known for aggressive styling, strong torque, and rider-focused ergonomics.',
  'Suzuki': 'Suzuki delivers sporty and touring machines with refined engines, strong dynamics, and a balance of comfort and performance.'
};
const categoryInfo = {
  'Sports': 'Sports bikes bring sharp handling, high-revving engines, and rider-focused performance for an adrenaline-packed ride.',
  'Cruiser': 'Cruiser bikes are designed for relaxed highway comfort, strong low-end torque, and a distinctive road presence.',
  'Electric': 'Electric bikes and scooters deliver quiet, instant torque and efficient city commuting with low running costs and modern tech.',
  'Scooter': 'Scooters are easy-to-ride urban commuters with comfortable ergonomics, automatic transmission, and practical storage.',
  'Premium': 'Premium motorcycles combine advanced features, refined fit and finish, and elevated performance for a standout ownership experience.',
  'Commuter': 'Commuter bikes focus on practicality, fuel efficiency, and comfortable daily travel with a strong value proposition.',
  'Naked': 'Naked bikes deliver stripped-back styling, upright ergonomics, and versatile street-ready performance for everyday riding.'
};
const sparePartTemplates = [
  { category: 'Brakes', name: 'Brake Pad Set', basePrice: 1299 },
  { category: 'Brakes', name: 'Disc Rotor', basePrice: 2899 },
  { category: 'Tires', name: 'Tubeless Tire', basePrice: 3299 },
  { category: 'Tires', name: 'Tube Set', basePrice: 799 },
  { category: 'Engine', name: 'Air Filter', basePrice: 699 },
  { category: 'Engine', name: 'Oil Filter', basePrice: 499 },
  { category: 'Electrical', name: 'Battery', basePrice: 3999 },
  { category: 'Electrical', name: 'Headlight Assembly', basePrice: 2599 },
  { category: 'Drivetrain', name: 'Chain Kit', basePrice: 1899 },
  { category: 'Suspension', name: 'Shock Absorber', basePrice: 5499 },
  { category: 'Bodywork', name: 'Fuel Tank Cap', basePrice: 799 },
  { category: 'Accessories', name: 'Phone Mount', basePrice: 899 }
];

function generateBikeData(count = 300) {
  bikeData.length = 0;
  for (let i = 0; i < count; i += 1) {
    const template = bikeTemplates[i % bikeTemplates.length];
    const variant = bikeVariants[i % bikeVariants.length];
    const series = 100 + (i % 5) * 50;
    const name = `${template.model} ${series} ${variant}`;
    const price = 75000 + ((i * 1250) % 250000);
    const oldPrice = price + 5000 + ((i * 220) % 10000);
    const stockLabel = i % 7 === 0 ? 'Limited stock' : 'In Stock';
    const tag = i % 8 === 0 ? 'Best Seller' : i % 6 === 0 ? 'New Arrival' : '';
    const fuelType = template.category === 'Electric' ? 'Electric' : 'Petrol';

    bikeData.push({
      id: `bike-${1000 + i}`,
      brand: template.brand,
      category: template.category,
      model: name,
      price,
      oldPrice,
      engine: template.engine ? `${template.engine}cc` : 'Electric Motor',
      mileage: template.category === 'Electric' ? `${template.mileage} km range` : `${template.mileage} kmpl`,
      topSpeed: `${template.topSpeed} km/h`,
      fuelType,
      abs: template.abs,
      weight: `${template.weight} kg`,
      tank: template.tank ? `${template.tank} L` : 'N/A',
      seatHeight: `${template.seatHeight} mm`,
      stock: stockLabel,
      badge: tag,
      image: `https://placehold.co/560x420/2b0812/e8b84b?text=${encodeURIComponent(name)}`,
      description: `${template.brand} ${name} is a modern ${template.category.toLowerCase()} motorcycle designed for confident performance on city streets and highway miles. With premium technology, sharp styling and reliable build quality, it is ready for every ride.`,
      features: [
        `Advanced ${template.abs} braking`,
        `Comfort-tuned ergonomic seats`,
        `LED lighting and digital console`,
        `Engineered for dependable everyday riding`
      ]
    });
  }
}

function generateSparePartsData(count = 120) {
  sparePartsData.length = 0;
  for (let i = 0; i < count; i += 1) {
    const template = sparePartTemplates[i % sparePartTemplates.length];
    const variant = bikeVariants[i % bikeVariants.length];
    const name = `${template.name} ${variant}`;
    const price = template.basePrice + ((i % 4) * 250);
    const sku = `SP-${1000 + i}`;
    sparePartsData.push({
      sku,
      name,
      category: template.category,
      price,
      stock: i % 5 === 0 ? 'Limited' : 'In Stock',
      badge: i % 7 === 0 ? 'Best Seller' : i % 5 === 0 ? 'New' : '',
      description: `Genuine ${template.category.toLowerCase()} part compatible with popular motorcycles and scooters, built for reliability and long service life.`,
      compatibility: 'Most premium commuter, cruiser and sport bikes',
      image: `https://placehold.co/560x420/2b0812/e8b84b?text=${encodeURIComponent(name)}`
    });
  }
}

function getBikeById(id) {
  return bikeData.find((bike) => bike.id === id);
}

function getSparePartBySku(sku) {
  return sparePartsData.find((part) => part.sku === sku);
}

function getFilteredBikes() {
  return bikeData.filter((bike) => {
    const brandMatch = !currentBikeFilters.brand || bike.brand === currentBikeFilters.brand;
    const categoryMatch = !currentBikeFilters.category || bike.category === currentBikeFilters.category;
    const searchMatch = !currentBikeFilters.search || bike.model.toLowerCase().includes(currentBikeFilters.search);
    let priceMatch = true;
    if (currentBikeFilters.price) {
      const [min, max] = currentBikeFilters.price.split('-').map(Number);
      const numericPrice = Number(bike.price);
      priceMatch = max ? numericPrice >= min && numericPrice <= max : numericPrice >= min;
    }
    return brandMatch && categoryMatch && searchMatch && priceMatch;
  });
}

function getBikeBookingUrl(bike) {
  const bookingUrls = {
    'Royal Enfield': 'https://www.royalenfield.com/in/en/',
    KTM: 'https://www.ktm.com/en-in.html',
    Bajaj: 'https://www.bajajauto.com/',
    Yamaha: 'https://www.yamaha-motor-india.com/',
    Honda: 'https://www.honda2wheelersindia.com/',
    Ather: 'https://www.atherenergy.com/',
    TVS: 'https://www.tvsmotor.com/',
    'Ola Electric': 'https://www.olaelectric.com/',
    Suzuki: 'https://www.suzukimotorcycle.co.in/',
    Hero: 'https://www.heromotocorp.com/en-in/',
    BMW: 'https://www.bmw-motorrad.in/en/index.html',
    Ducati: 'https://www.ducati.com/in/en/'
  };
  return bookingUrls[bike.brand] || 'https://www.royalenfield.com/in/en/';
}

function renderBikePagination(totalItems) {
  const container = document.getElementById('bikePagination');
  if (!container) return;
  const totalPages = Math.max(1, Math.ceil(totalItems / bikesPerPage));
  container.innerHTML = '';
  const prev = document.createElement('button');
  prev.className = 'page-item-btn';
  prev.disabled = currentBikePage === 1;
  prev.innerHTML = '<i class="fa-solid fa-chevron-left"></i>';
  prev.addEventListener('click', () => {
    if (currentBikePage > 1) {
      currentBikePage -= 1;
      renderBikePage();
    }
  });
  container.appendChild(prev);

  for (let page = 1; page <= totalPages; page += 1) {
    const btn = document.createElement('button');
    btn.className = `page-item-btn${page === currentBikePage ? ' active' : ''}`;
    btn.type = 'button';
    btn.textContent = String(page);
    btn.addEventListener('click', () => {
      if (currentBikePage !== page) {
        currentBikePage = page;
        renderBikePage();
      }
    });
    container.appendChild(btn);
  }

  const next = document.createElement('button');
  next.className = 'page-item-btn';
  next.disabled = currentBikePage === totalPages;
  next.innerHTML = '<i class="fa-solid fa-chevron-right"></i>';
  next.addEventListener('click', () => {
    if (currentBikePage < totalPages) {
      currentBikePage += 1;
      renderBikePage();
    }
  });
  container.appendChild(next);
}

function renderBikePage() {
  const grid = document.getElementById('bikeGrid');
  if (!grid) return;
  const info = document.getElementById('bikeFilterInfo');
  const headline = document.getElementById('bikeFilterHeadline');
  const description = document.getElementById('bikeFilterDescription');

  const filtered = getFilteredBikes();
  const totalPages = Math.max(1, Math.ceil(filtered.length / bikesPerPage));
  if (currentBikePage > totalPages) currentBikePage = totalPages;
  const start = (currentBikePage - 1) * bikesPerPage;
  const pageItems = filtered.slice(start, start + bikesPerPage);

  grid.innerHTML = pageItems.map((bike) => `
    <div class="col-lg-4 col-md-6" data-bike-item data-brand="${bike.brand}" data-category="${bike.category}" data-price="${bike.price}" data-name="${bike.model}">
      <div class="bike-card glass">
        <div class="bike-card-img">
          ${bike.badge ? `<span class="bike-tag">${bike.badge}</span>` : ''}
          <button class="bike-wishlist-btn" data-wishlist-id="${bike.id}" aria-label="Wishlist"><i class="fa-regular fa-heart"></i></button>
          <img src="${bike.image}" alt="${bike.model}">
        </div>
        <div class="bike-card-body">
          <span class="bike-card-brand">${bike.brand}</span>
          <h3 class="bike-card-title">${bike.model}</h3>
          <div class="bike-specs-row"><span><i class="fa-solid fa-gauge"></i> ${bike.engine}</span><span><i class="fa-solid fa-gas-pump"></i> ${bike.mileage}</span></div>
          <div class="bike-card-footer"><div class="bike-price"><span class="price-current">₹${bike.price.toLocaleString()}</span><span class="price-old">₹${bike.oldPrice.toLocaleString()}</span></div><div class="d-flex gap-2"><a href="bike-details.html?id=${bike.id}" class="btn btn-primary btn-sm">View</a><a href="${getBikeBookingUrl(bike)}" target="_blank" rel="noopener noreferrer" class="btn btn-outline btn-sm">Book Now</a><button class="btn btn-outline btn-sm" type="button" onclick="selectForCompare('${bike.id}')"><i class="fa-solid fa-code-compare"></i> Compare</button></div></div>
        </div>
      </div>
    </div>
  `).join('');

  if (info && headline && description) {
    const brand = currentBikeFilters.brand;
    const category = currentBikeFilters.category;
    const titleParts = [];
    const descriptionParts = [];

    if (brand) {
      titleParts.push(`${brand} Bikes`);
      descriptionParts.push(brandInfo[brand] || `Explore current ${brand} models with specs, pricing and feature detail.`);
    }
    if (category) {
      titleParts.push(`${category} Bikes`);
      descriptionParts.push(categoryInfo[category] || `Browse ${category.toLowerCase()} bikes across top brands and find the best fit for your ride.`);
    }
    if (!brand && !category) {
      info.style.display = 'none';
    } else {
      info.style.display = 'block';
      headline.textContent = `Showing ${filtered.length} bike${filtered.length === 1 ? '' : 's'} ${brand || category ? `for ${[brand, category].filter(Boolean).join(' / ')}` : ''}`;
      description.textContent = descriptionParts.join(' ');
    }
  }

  renderBikePagination(filtered.length);
  updateBikeResultsCount();
  initWishlistButtons();
  updateWishlistStatus();
}

function renderSparePartsPage() {
  const grid = document.getElementById('partsGrid');
  if (!grid) return;
  grid.innerHTML = sparePartsData.map((part) => `
    <article class="part-card glass" data-part-item data-category="${part.category}" data-name="${part.name.toLowerCase()}" data-sku="${part.sku}">
      <div class="d-flex justify-content-between align-items-start gap-2 mb-3">
        <span class="part-badge">${part.category}</span>
        ${part.badge ? `<span class="part-badge" style="background:rgba(255,59,87,.14);color:var(--accent-red);">${part.badge}</span>` : ''}
      </div>
      <h3>${part.name}</h3>
      <div class="part-meta"><span>SKU ${part.sku}</span><span class="part-price">₹${part.price.toLocaleString()}</span></div>
      <p class="text-muted" style="font-size:.92rem;line-height:1.5;">${part.stock} • ${part.compatibility}.</p>
      <div class="part-actions">
        <a href="spare-part-details.html?sku=${part.sku}" class="btn btn-outline btn-sm">View Details</a>
        <div class="d-flex gap-2">
          <button class="btn btn-outline btn-sm" type="button" onclick="addSparePartToCart('${part.sku}')"><i class="fa-solid fa-cart-plus"></i> Add</button>
          <button class="btn btn-primary btn-sm wishlist-toggle" data-wishlist-id="part-${part.sku}"><i class="fa-regular fa-heart"></i><span class="wishlist-text"> Wishlist</span></button>
        </div>
      </div>
    </article>
  `).join('');
  const visibleCount = document.getElementById('visibleCount');
  if (visibleCount) visibleCount.textContent = sparePartsData.length;
  initWishlistButtons();
  updateWishlistStatus();
}

function renderWishlistPage() {
  const wishlistGrid = document.getElementById('wishlistGrid');
  if (!wishlistGrid) return;
  const savedIds = getWishlist();
  const items = savedIds.map((itemId) => resolveWishlistItem(itemId)).filter(Boolean);

  if (!items.length) {
    wishlistGrid.innerHTML = `
      <div class="empty-state glass">
        <i class="fa-solid fa-heart-circle-plus"></i>
        <h3>Your wishlist is empty</h3>
        <p>Save bikes and spare parts while browsing, then come back here to review them later.</p>
        <a href="bikes.html" class="btn btn-primary mt-3">Browse Bikes</a>
      </div>
    `;
    return;
  }

  wishlistGrid.innerHTML = items.map((item) => {
    if (item.sku) {
      return `
        <article class="wishlist-card glass">
          <div class="wishlist-image"><img src="${item.image}" alt="${item.name}"></div>
          <div>
            <h3>${item.name}</h3>
            <div class="wishlist-meta"><span>${item.category}</span><span>SKU ${item.sku}</span><span>₹${item.price.toLocaleString()}</span></div>
            <div class="wishlist-actions">
              <a href="spare-part-details.html?sku=${item.sku}" class="btn btn-primary btn-sm">View Details</a>
              <button class="btn btn-outline btn-sm wishlist-toggle" data-wishlist-id="part-${item.sku}"><i class="fa-solid fa-trash"></i><span class="wishlist-text"> Remove</span></button>
            </div>
          </div>
        </article>
      `;
    }
    return `
      <article class="wishlist-card glass">
        <div class="wishlist-image"><img src="${item.image}" alt="${item.model}"></div>
        <div>
          <h3>${item.model}</h3>
          <div class="wishlist-meta"><span>${item.brand}</span><span>${item.category}</span><span>₹${item.price.toLocaleString()}</span></div>
          <div class="wishlist-actions">
            <a href="bike-details.html?id=${item.id}" class="btn btn-primary btn-sm">View Details</a>
            <button class="btn btn-outline btn-sm wishlist-toggle" data-wishlist-id="${item.id}"><i class="fa-solid fa-trash"></i><span class="wishlist-text"> Remove</span></button>
          </div>
        </div>
      </article>
    `;
  }).join('');
  initWishlistButtons();
  updateWishlistStatus();
}

function renderBikeDetailsPage() {
  const detailContainer = document.getElementById('detailPage');
  if (!detailContainer) return;
  const params = new URLSearchParams(window.location.search);
  const bikeId = params.get('id');
  const bike = getBikeById(bikeId);
  if (!bike) {
    detailContainer.innerHTML = `
      <section class="section">
        <div class="container-xl glass p-5 text-center">
          <h2 class="section-title">Bike not found</h2>
          <p class="section-subtitle">Please return to the bikes page and choose from our available inventory.</p>
          <a href="bikes.html" class="btn btn-primary">Browse Bikes</a>
        </div>
      </section>
    `;
    return;
  }

  const related = bikeData.filter((item) => item.category === bike.category && item.id !== bike.id).slice(0, 4);
  detailContainer.innerHTML = `
    <section class="page-hero-sm">
      <div class="container-xl breadcrumb-nav"><a href="index.html">Home</a> / <a href="bikes.html">Bikes</a> / <span class="text-gold">${bike.model}</span></div>
    </section>
    <section class="section pt-3">
      <div class="container-xl">
        <div class="row g-5">
          <div class="col-lg-6">
            <div class="gallery-main glass"><img id="mainImage" src="${bike.image}" alt="${bike.model}"></div>
            <div class="gallery-thumbs d-flex gap-3 mt-3">
              ${[bike.image, bike.image, bike.image].map((src, index) => `<img src="${src}" class="${index === 0 ? 'active' : ''}" alt="${bike.model} view" onclick="document.getElementById('mainImage').src=this.src;document.querySelectorAll('.gallery-thumbs img').forEach(i=>i.classList.remove('active'));this.classList.add('active');">`).join('')}
            </div>
          </div>
          <div class="col-lg-6">
            <span class="bike-card-brand">${bike.brand}</span>
            <h1 class="section-title" style="font-size:2.3rem;">${bike.model}</h1>
            <div class="d-flex align-items-center gap-3 mb-3">
              <span class="testimonial-stars"><i class="fa-solid fa-star"></i><i class="fa-solid fa-star"></i><i class="fa-solid fa-star"></i><i class="fa-solid fa-star"></i><i class="fa-solid fa-star-half-stroke"></i></span>
              <span class="text-muted small">4.${(bikeData.indexOf(bike) % 3) + 3} (8.1k reviews)</span>
              <span class="stock-badge">${bike.stock}</span>
            </div>
            <div class="d-flex align-items-baseline gap-3 mb-4">
              <span class="price-current" style="font-size:2rem;">₹${bike.price.toLocaleString()}</span>
              <span class="price-old" style="font-size:1rem;">₹${bike.oldPrice.toLocaleString()}</span>
            </div>
            <p class="section-subtitle mb-4">${bike.description}</p>
            <div class="mb-4">
              <label class="d-block mb-2 text-muted small">Key specs</label>
              <div class="d-flex flex-wrap gap-3">
                <span class="part-badge">${bike.fuelType}</span>
                <span class="part-badge">${bike.category}</span>
                <span class="part-badge">${bike.abs}</span>
              </div>
            </div>
            <div class="d-flex gap-3 flex-wrap mb-4">
              <button class="btn btn-primary" data-wishlist-id="${bike.id}"><i class="fa-regular fa-heart"></i> Add to Wishlist</button>
              <a href="cart.html" class="btn btn-outline"><i class="fa-solid fa-cart-shopping"></i> Add to Cart</a>
              <a href="compare.html" class="btn btn-outline"><i class="fa-solid fa-code-compare"></i> Compare</a>
              <a href="${getBikeBookingUrl(bike)}" target="_blank" rel="noopener noreferrer" class="btn btn-outline"><i class="fa-solid fa-bookmark"></i> Book Now</a>
            </div>
            <div class="glass p-3 d-flex align-items-center gap-3">
              <i class="fa-solid fa-shield-halved text-gold fs-4"></i>
              <div><strong>2 Years Warranty</strong><p class="text-muted small mb-0">Includes free first service and roadside assistance.</p></div>
            </div>
          </div>
        </div>

        <div class="mt-5 glass p-4">
          <h3>Specifications</h3>
          <div class="row">
            <div class="col-md-6">
              <div class="spec-detail-row"><span>Engine</span><span>${bike.engine}</span></div>
              <div class="spec-detail-row"><span>Mileage</span><span>${bike.mileage}</span></div>
              <div class="spec-detail-row"><span>Top Speed</span><span>${bike.topSpeed}</span></div>
              <div class="spec-detail-row"><span>Fuel Type</span><span>${bike.fuelType}</span></div>
            </div>
            <div class="col-md-6">
              <div class="spec-detail-row"><span>ABS</span><span>${bike.abs}</span></div>
              <div class="spec-detail-row"><span>Weight</span><span>${bike.weight}</span></div>
              <div class="spec-detail-row"><span>Tank Capacity</span><span>${bike.tank}</span></div>
              <div class="spec-detail-row"><span>Seat Height</span><span>${bike.seatHeight}</span></div>
            </div>
          </div>
        </div>

        <div class="mt-5">
          <h3 class="section-title" style="font-size:1.6rem;">You May Also Like</h3>
          <div class="row g-4 mt-1">
            ${related.map((relatedBike) => `
              <div class="col-lg-3 col-md-6">
                <div class="bike-card glass">
                  <div class="bike-card-img"><img src="${relatedBike.image}" alt="${relatedBike.model}"></div>
                  <div class="bike-card-body"><span class="bike-card-brand">${relatedBike.brand}</span><h3 class="bike-card-title">${relatedBike.model}</h3><div class="bike-card-footer"><span class="price-current">₹${relatedBike.price.toLocaleString()}</span><div class="d-flex gap-2"><a href="bike-details.html?id=${relatedBike.id}" class="btn btn-primary btn-sm">View</a><a href="${getBikeBookingUrl(relatedBike)}" target="_blank" rel="noopener noreferrer" class="btn btn-outline btn-sm">Book Now</a></div></div></div>
                </div>
              </div>
            `).join('')}
          </div>
        </div>
      </div>
    </section>
  `;
  initWishlistButtons();
  updateWishlistStatus();
}

function renderSparePartDetailsPage() {
  const detailContainer = document.getElementById('partDetailPage');
  if (!detailContainer) return;
  const params = new URLSearchParams(window.location.search);
  const sku = params.get('sku');
  const part = getSparePartBySku(sku);
  if (!part) {
    detailContainer.innerHTML = `
      <section class="section">
        <div class="container-xl glass p-5 text-center">
          <h2 class="section-title">Part not found</h2>
          <p class="section-subtitle">Please return to the spare parts section and choose from our inventory.</p>
          <a href="spare-parts.html" class="btn btn-primary">Browse Spare Parts</a>
        </div>
      </section>
    `;
    return;
  }

  detailContainer.innerHTML = `
    <section class="page-hero-sm">
      <div class="container-xl breadcrumb-nav"><a href="index.html">Home</a> / <a href="spare-parts.html">Spare Parts</a> / <span class="text-gold">${part.name}</span></div>
    </section>
    <section class="section pt-3">
      <div class="container-xl">
        <div class="row g-5">
          <div class="col-lg-6">
            <div class="gallery-main glass"><img src="${part.image}" alt="${part.name}"></div>
          </div>
          <div class="col-lg-6">
            <span class="section-eyebrow">${part.category}</span>
            <h1 class="section-title" style="font-size:2.3rem;">${part.name}</h1>
            <div class="d-flex align-items-center gap-3 mb-3">
              <span class="stock-badge">${part.stock}</span>
            </div>
            <div class="d-flex align-items-baseline gap-3 mb-4">
              <span class="price-current" style="font-size:2rem;">₹${part.price.toLocaleString()}</span>
            </div>
            <p class="section-subtitle mb-4">${part.description}</p>
            <div class="mb-4">
              <p class="text-muted">Compatible with a wide range of premium bikes and scooters. Ready to ship with secure packaging.</p>
            </div>
            <div class="d-flex gap-3 flex-wrap mb-4">
              <button class="btn btn-primary" data-wishlist-id="part-${part.sku}"><i class="fa-regular fa-heart"></i> Add to Wishlist</button>
              <a href="cart.html" class="btn btn-outline"><i class="fa-solid fa-cart-shopping"></i> Add to Cart</a>
            </div>
          </div>
        </div>
        <div class="mt-5 glass p-4">
          <h3>Part Details</h3>
          <div class="spec-detail-row"><span>SKU</span><span>${part.sku}</span></div>
          <div class="spec-detail-row"><span>Category</span><span>${part.category}</span></div>
          <div class="spec-detail-row"><span>Availability</span><span>${part.stock}</span></div>
          <div class="spec-detail-row"><span>Compatibility</span><span>${part.compatibility}</span></div>
        </div>
      </div>
    </section>
  `;
  initWishlistButtons();
  updateWishlistStatus();
}

function updateBikeResultsCount() {
  const filtered = getFilteredBikes();
  const currentCount = document.querySelectorAll('[data-bike-item]').length;
  const resultCount = document.getElementById('bikeResultsCount');
  if (resultCount) resultCount.textContent = currentCount;
  const totalEl = document.getElementById('bikeTotalCount');
  if (totalEl) totalEl.textContent = filtered.length;
  const pageNumberEl = document.getElementById('bikePageNumber');
  if (pageNumberEl) pageNumberEl.textContent = currentBikePage;
  const pageTotalEl = document.getElementById('bikePageTotal');
  if (pageTotalEl) pageTotalEl.textContent = Math.max(1, Math.ceil(filtered.length / bikesPerPage));
}

function filterBikes() {
  currentBikeFilters.brand = document.getElementById('filterBrand')?.value || '';
  currentBikeFilters.category = document.getElementById('filterCategory')?.value || '';
  currentBikeFilters.price = document.getElementById('filterPrice')?.value || '';
  currentBikeFilters.search = document.getElementById('filterSearch')?.value.toLowerCase() || '';
  currentBikePage = 1;
  renderBikePage();
}

// Called from bikes listing to pick a bike to compare and go to compare page
function selectForCompare(bikeId) {
  const bike = getBikeById(bikeId);
  if (!bike) return;
  // store model name so compare page can preselect it
  localStorage.setItem('bikezone_compare_pick', bike.model);
  window.location.href = 'compare.html';
}

function filterSpareParts() {
  const search = document.getElementById('partsSearch')?.value.toLowerCase().trim() || '';
  const category = document.getElementById('partsCategory')?.value || '';
  let visibleCount = 0;

  document.querySelectorAll('[data-part-item]').forEach((card) => {
    const matchesCategory = !category || card.dataset.category === category;
    const matchesSearch = !search || card.dataset.name.includes(search);
    const isVisible = matchesCategory && matchesSearch;
    card.style.display = isVisible ? '' : 'none';
    if (isVisible) visibleCount += 1;
  });

  const visibleCountEl = document.getElementById('visibleCount');
  if (visibleCountEl) visibleCountEl.textContent = visibleCount;
}

function resetSpareFilters() {
  document.getElementById('partsSearch').value = '';
  document.getElementById('partsCategory').value = '';
  filterSpareParts();
}

window.filterBikes = filterBikes;
window.filterSpareParts = filterSpareParts;
