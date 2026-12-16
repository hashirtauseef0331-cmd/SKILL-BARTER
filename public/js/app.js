(() => {
  'use strict';

  const DEMO_MENTOR_IDS = [1, 2, 3];

  const state = {
    user: null,
    activeTab: 'marketplace',
    category: 'All',
    search: '',
    bookingFilter: 'ALL',
    authMode: 'login',
    skills: [],
    bookings: [],
    ledger: [],
    selectedSkill: null,
    reviewBooking: null,
    selectedRating: 5
  };

  // ---------- Helpers ----------
  const $ = (id) => document.getElementById(id);
  const escapeHtml = (str = '') =>
    String(str).replace(/[&<>"']/g, (m) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));

  const getInitials = (name = '') =>
    name.split(' ').filter(Boolean).slice(0, 2).map((p) => p[0].toUpperCase()).join('') || '?';

  const getToken = () => localStorage.getItem('skillbarter_token');

  function formatDateTime(value) {
    if (!value) return '';
    const d = new Date(value);
    if (Number.isNaN(d.getTime())) return value;
    return d.toLocaleString([], {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  }

  function getStartOfTomorrow() {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 0, 0, 0, 0);
  }

  function toLocalInputValue(date) {
    const d = new Date(date.getTime() - date.getTimezoneOffset() * 60000);
    return d.toISOString().slice(0, 16);
  }

  function getTomorrowMinLocal() {
    return toLocalInputValue(getStartOfTomorrow());
  }

  function defaultLocalDatetime() {
    const tomorrow = new Date(Date.now() + 24 * 60 * 60 * 1000);
    return toLocalInputValue(tomorrow);
  }

  function isValidNextDayOrLater(value) {
    if (!value) return false;
    const picked = new Date(value);
    if (Number.isNaN(picked.getTime())) return false;
    return picked >= getStartOfTomorrow();
  }

  function showToast(message, type = 'success') {
    const container = $('toast-container');
    const el = document.createElement('div');
    el.className = `toast toast-${type}`;
    el.textContent = message;
    container.appendChild(el);
    setTimeout(() => {
      el.style.opacity = '0';
      el.style.transition = 'opacity 0.2s ease';
      setTimeout(() => el.remove(), 220);
    }, 3400);
  }

  async function api(path, options = {}) {
    const token = getToken();
    const headers = {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers
    };
    const res = await fetch(`/api${path}`, { ...options, headers });
    const data = await res.json();
    if (!res.ok || !data.success) {
      throw new Error(data.message || 'Request failed');
    }
    return data;
  }

  function openModal(id) {
    $(id).classList.remove('hidden');
  }

  function closeModal(id) {
    $(id).classList.add('hidden');
  }

  // ---------- Rendering ----------
  function renderAuthUI() {
    const isLoggedIn = Boolean(state.user);
    $('guest-actions').classList.toggle('hidden', isLoggedIn);
    $('user-actions').classList.toggle('hidden', !isLoggedIn);
    document.querySelectorAll('.auth-only').forEach((el) => {
      el.classList.toggle('hidden', !isLoggedIn);
    });

    if (isLoggedIn) {
      $('nav-credits').textContent = `⏱ ${Number(state.user.time_credits).toFixed(2)} Credits`;
      const locked = Number(state.user.locked_credits);
      $('nav-escrow').classList.toggle('hidden', locked <= 0);
      $('nav-escrow').textContent = `🔒 ${locked.toFixed(2)} Escrow`;
      $('btn-logout').textContent = `Logout (${state.user.full_name.split(' ')[0]})`;
      $('hero-cta-btn').textContent = '+ Offer Your Skill';
    } else {
      $('hero-cta-btn').textContent = 'Get Started — 3.00 Free Credits';
    }
  }

  function switchTab(tabName) {
    if ((tabName === 'bookings' || tabName === 'ledger') && !state.user) {
      openAuthModal('login');
      return;
    }
    state.activeTab = tabName;
    document.querySelectorAll('.nav-tab').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.tab === tabName);
    });
    document.querySelectorAll('.tab-panel').forEach((panel) => {
      panel.classList.toggle('hidden', panel.id !== `tab-${tabName}`);
    });
  }

  function renderSkills() {
    $('stat-skills-count').textContent = String(state.skills.length);
    const grid = $('skills-grid');
    const empty = $('skills-empty');

    if (state.skills.length === 0) {
      grid.innerHTML = '';
      empty.classList.remove('hidden');
      return;
    }
    empty.classList.add('hidden');

    grid.innerHTML = state.skills
      .map((s) => {
        const isOwner = state.user && state.user.id === s.user_id;
        const slotHtml = s.available_at
          ? `<div class="skill-slot">📅 Available: ${escapeHtml(formatDateTime(s.available_at))}</div>`
          : '';

        return `
          <article class="card">
            <div class="card-top">
              <span class="badge badge-cat">${escapeHtml(s.category)}</span>
              <span class="badge badge-rate">${Number(s.hourly_rate_credits).toFixed(2)} Cr / hr</span>
            </div>
            <h3 class="card-title">${escapeHtml(s.title)}</h3>
            <p class="card-desc">${escapeHtml(s.description)}</p>
            <div class="card-tags">
              <span class="mini-tag">${escapeHtml(s.skill_level)}</span>
              <span class="mini-tag">${escapeHtml(s.mode)}</span>
            </div>
            ${slotHtml}
            <div class="card-meta">
              <div class="mentor-info">
                <div class="mentor-avatar">${escapeHtml(getInitials(s.mentor_name))}</div>
                <div>
                  <strong>${escapeHtml(s.mentor_name)}</strong>
                  <div style="font-size:0.78rem;color:var(--text-muted)">
                    ★ ${Number(s.mentor_rating || 0).toFixed(1)} (${s.mentor_reviews || 0} reviews)
                  </div>
                </div>
              </div>
              ${
                isOwner
                  ? `<button class="btn btn-danger btn-sm" data-delete-skill="${s.id}">Remove</button>`
                  : `<button class="btn btn-primary btn-sm" data-book-skill="${s.id}">Book Session</button>`
              }
            </div>
          </article>
        `;
      })
      .join('');
  }

  function renderBookings() {
    if (!state.user) return;
    const filtered = state.bookings.filter((b) => {
      if (state.bookingFilter === 'LEARNING') return b.learner_id === state.user.id;
      if (state.bookingFilter === 'TEACHING') return b.mentor_id === state.user.id;
      return true;
    });

    const tbody = $('bookings-tbody');
    const empty = $('bookings-empty');
    if (filtered.length === 0) {
      tbody.innerHTML = '';
      empty.classList.remove('hidden');
      return;
    }
    empty.classList.add('hidden');

    tbody.innerHTML = filtered
      .map((b) => {
        const isMentor = b.mentor_id === state.user.id;
        const isLearner = b.learner_id === state.user.id;
        const canAcceptReject = isMentor || (isLearner && DEMO_MENTOR_IDS.includes(b.mentor_id));
        let actions = '';

        if (canAcceptReject && b.status === 'PENDING') {
          actions += `<button class="btn btn-primary btn-sm" data-status-id="${b.id}" data-status-next="ACCEPTED">Accept</button>`;
          actions += `<button class="btn btn-danger btn-sm" data-status-id="${b.id}" data-status-next="REJECTED">Reject</button>`;
        }
        if (canAcceptReject && b.status === 'ACCEPTED') {
          actions += `<button class="btn btn-primary btn-sm" data-status-id="${b.id}" data-status-next="COMPLETED">Mark Completed</button>`;
        }
        if (isLearner && ['PENDING', 'ACCEPTED'].includes(b.status)) {
          actions += `<button class="btn btn-secondary btn-sm" data-status-id="${b.id}" data-status-next="CANCELLED">Cancel</button>`;
        }
        if (isLearner && b.status === 'COMPLETED' && !b.review_id) {
          actions += `<button class="btn btn-secondary btn-sm" data-review-id="${b.id}">Leave Review</button>`;
        }
        if (b.review_id) {
          actions += `<span style="font-size:0.82rem;color:#fcd34d;font-weight:700">★ ${b.review_rating}/5</span>`;
        }

        return `
          <tr>
            <td>
              <strong>${escapeHtml(b.skill_title)}</strong>
              <div style="font-size:0.78rem;color:var(--text-muted)">${b.duration_hours}h &middot; ${escapeHtml(b.skill_mode)}</div>
            </td>
            <td>${isMentor ? 'Mentor' : 'Learner'}</td>
            <td>${escapeHtml(isMentor ? b.learner_name : b.mentor_name)}</td>
            <td>${escapeHtml(formatDateTime(b.scheduled_at))}</td>
            <td>${Number(b.total_credits).toFixed(2)} Cr</td>
            <td><span class="badge badge-${escapeHtml(b.status)}">${escapeHtml(b.status)}</span></td>
            <td><div class="booking-actions">${actions || '—'}</div></td>
          </tr>
        `;
      })
      .join('');
  }

  function renderLedger() {
    const tbody = $('ledger-tbody');
    const empty = $('ledger-empty');
    if (state.ledger.length === 0) {
      tbody.innerHTML = '';
      empty.classList.remove('hidden');
      return;
    }
    empty.classList.add('hidden');

    tbody.innerHTML = state.ledger
      .map((item) => {
        const amt = Number(item.amount);
        const pos = amt >= 0;
        return `
          <tr>
            <td>${escapeHtml(formatDateTime(item.created_at))}</td>
            <td><span class="badge badge-cat">${escapeHtml(item.transaction_type.replace('_', ' '))}</span></td>
            <td>${escapeHtml(item.description)}</td>
            <td class="${pos ? 'amount-pos' : 'amount-neg'}">${pos ? `+${amt.toFixed(2)}` : amt.toFixed(2)} Cr</td>
          </tr>
        `;
      })
      .join('');
  }

  // ---------- Data Fetching ----------
  async function loadSkills() {
    const params = new URLSearchParams();
    if (state.search) params.set('search', state.search);
    if (state.category !== 'All') params.set('category', state.category);
    try {
      const res = await api(`/skills?${params.toString()}`);
      state.skills = res.data.skills;
      renderSkills();
    } catch (err) {
      showToast(err.message, 'error');
    }
  }

  async function loadPrivateData() {
    if (!getToken()) {
      state.user = null;
      state.bookings = [];
      state.ledger = [];
      renderAuthUI();
      renderSkills();
      return;
    }
    try {
      const [meRes, bookingsRes, ledgerRes] = await Promise.all([
        api('/auth/me'),
        api('/bookings'),
        api('/bookings/ledger')
      ]);
      state.user = meRes.data.user;
      state.bookings = bookingsRes.data.bookings;
      state.ledger = ledgerRes.data.ledger;
      renderAuthUI();
      renderSkills();
      renderBookings();
      renderLedger();
    } catch {
      localStorage.removeItem('skillbarter_token');
      state.user = null;
      renderAuthUI();
      renderSkills();
    }
  }

  // ---------- Modal Helpers ----------
  function openAuthModal(mode = 'login') {
    state.authMode = mode;
    const isReg = mode === 'register';
    $('auth-title').textContent = isReg ? 'Join SkillBarter' : 'Welcome Back';
    $('auth-name-group').classList.toggle('hidden', !isReg);
    $('auth-bio-group').classList.toggle('hidden', !isReg);
    $('auth-name').required = isReg;
    $('auth-submit-btn').textContent = isReg ? 'Create Account (+3.00 Credits)' : 'Sign In';
    $('auth-switch-text').textContent = isReg ? 'Already have an account?' : "Don't have an account?";
    $('auth-switch-btn').textContent = isReg ? 'Sign In' : 'Sign Up';
    openModal('modal-auth');
  }

  function openOfferSkillModal() {
    $('skill-available-at').min = getTomorrowMinLocal();
    $('skill-available-at').value = defaultLocalDatetime();
    openModal('modal-skill');
  }

  function updateEscrowPreview() {
    if (!state.selectedSkill || !state.user) return;
    const duration = Number($('book-duration').value);
    const total = Number((Number(state.selectedSkill.hourly_rate_credits) * duration).toFixed(2));
    const available = Number(state.user.time_credits);
    const box = $('book-escrow-summary');
    const submitBtn = $('book-submit-btn');

    if (available < total) {
      box.className = 'insufficient-box';
      box.innerHTML = `<strong>Insufficient Credits:</strong> You need <strong>${total.toFixed(2)} Cr</strong>, but have <strong>${available.toFixed(2)} Cr</strong>. Offer a skill to earn more!`;
      submitBtn.disabled = true;
      submitBtn.textContent = 'Not Enough Credits';
    } else {
      box.className = 'escrow-box';
      box.innerHTML = `<strong>Escrow Summary:</strong> <strong>${total.toFixed(2)} Time Credits</strong> will be locked safely and released to ${escapeHtml(state.selectedSkill.mentor_name)} only after the session is completed.`;
      submitBtn.disabled = false;
      submitBtn.textContent = `Confirm & Lock ${total.toFixed(2)} Credits`;
    }
  }

  function openBookModal(skillId) {
    if (!state.user) {
      openAuthModal('login');
      return;
    }
    const skill = state.skills.find((s) => s.id === Number(skillId));
    if (!skill) return;
    state.selectedSkill = skill;
    $('book-modal-title').textContent = `Book: ${skill.title}`;
    $('book-modal-meta').textContent = `Mentor: ${skill.mentor_name} · Rate: ${Number(skill.hourly_rate_credits).toFixed(2)} Credits/hr`;

    const minVal = getTomorrowMinLocal();
    $('book-date').min = minVal;

    const slotBox = $('book-mentor-slot');
    if (skill.available_at && isValidNextDayOrLater(skill.available_at)) {
      slotBox.classList.remove('hidden');
      $('book-mentor-slot-text').textContent = formatDateTime(skill.available_at);
      $('book-date').value = skill.available_at.slice(0, 16);
    } else {
      slotBox.classList.add('hidden');
      $('book-date').value = defaultLocalDatetime();
    }

    $('book-duration').value = '1';
    $('book-notes').value = '';
    updateEscrowPreview();
    openModal('modal-book');
  }

  function updateStarPicker(rating) {
    state.selectedRating = rating;
    document.querySelectorAll('#star-picker .star-btn').forEach((btn) => {
      btn.classList.toggle('active', Number(btn.dataset.value) <= rating);
    });
  }

  // ---------- Event Listeners ----------
  $('brand-home').addEventListener('click', () => switchTab('marketplace'));
  $('btn-open-auth').addEventListener('click', () => openAuthModal('login'));
  $('btn-open-skill').addEventListener('click', openOfferSkillModal);
  $('hero-cta-btn').addEventListener('click', () => {
    if (state.user) openOfferSkillModal();
    else openAuthModal('register');
  });
  $('hero-explore-btn').addEventListener('click', () => {
    $('marketplace-anchor').scrollIntoView({ behavior: 'smooth' });
  });

  $('btn-use-mentor-slot').addEventListener('click', () => {
    if (state.selectedSkill && state.selectedSkill.available_at) {
      if (!isValidNextDayOrLater(state.selectedSkill.available_at)) {
        showToast('Mentor slot is in the past. Please choose tomorrow or a future date.', 'error');
        return;
      }
      $('book-date').value = state.selectedSkill.available_at.slice(0, 16);
      showToast("Applied mentor's available date & time!");
    }
  });

  $('btn-logout').addEventListener('click', () => {
    localStorage.removeItem('skillbarter_token');
    state.user = null;
    state.bookings = [];
    state.ledger = [];
    renderAuthUI();
    renderSkills();
    switchTab('marketplace');
    showToast('Logged out successfully.');
  });

  document.querySelectorAll('.nav-tab').forEach((btn) => {
    btn.addEventListener('click', () => switchTab(btn.dataset.tab));
  });

  document.addEventListener('click', (e) => {
    const target = e.target;
    if (target.dataset && target.dataset.closeModal) {
      if (target.classList.contains('modal-backdrop') || target.classList.contains('modal-close')) {
        closeModal(target.dataset.closeModal);
      }
    }

    if (target.dataset.bookSkill) {
      openBookModal(target.dataset.bookSkill);
    }
    if (target.dataset.deleteSkill) {
      const id = Number(target.dataset.deleteSkill);
      api(`/skills/${id}`, { method: 'DELETE' })
        .then((res) => {
          showToast(res.message);
          loadSkills();
        })
        .catch((err) => showToast(err.message, 'error'));
    }

    if (target.dataset.statusId) {
      const id = Number(target.dataset.statusId);
      const next = target.dataset.statusNext;
      api(`/bookings/${id}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status: next })
      })
        .then((res) => {
          showToast(res.message);
          loadPrivateData();
        })
        .catch((err) => showToast(err.message, 'error'));
    }

    if (target.dataset.reviewId) {
      const id = Number(target.dataset.reviewId);
      const booking = state.bookings.find((b) => b.id === id);
      if (booking) {
        state.reviewBooking = booking;
        $('review-modal-title').textContent = `Rate ${booking.mentor_name}`;
        $('review-comment').value = '';
        updateStarPicker(5);
        openModal('modal-review');
      }
    }
  });

  let searchTimer;
  $('search-input').addEventListener('input', (e) => {
    const val = e.target.value;
    $('search-clear').classList.toggle('hidden', !val);
    clearTimeout(searchTimer);
    searchTimer = setTimeout(() => {
      state.search = val;
      loadSkills();
    }, 180);
  });

  $('search-clear').addEventListener('click', () => {
    $('search-input').value = '';
    $('search-clear').classList.add('hidden');
    state.search = '';
    loadSkills();
  });

  $('category-pills').addEventListener('click', (e) => {
    if (!e.target.classList.contains('cat-pill')) return;
    document.querySelectorAll('#category-pills .cat-pill').forEach((b) => b.classList.remove('active'));
    e.target.classList.add('active');
    state.category = e.target.dataset.cat;
    loadSkills();
  });

  $('booking-filter-pills').addEventListener('click', (e) => {
    if (!e.target.classList.contains('cat-pill')) return;
    document.querySelectorAll('#booking-filter-pills .cat-pill').forEach((b) => b.classList.remove('active'));
    e.target.classList.add('active');
    state.bookingFilter = e.target.dataset.filter;
    renderBookings();
  });

  $('auth-switch-btn').addEventListener('click', () => {
    openAuthModal(state.authMode === 'login' ? 'register' : 'login');
  });

  $('auth-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const btn = $('auth-submit-btn');
    btn.disabled = true;
    try {
      const payload =
        state.authMode === 'login'
          ? { email: $('auth-email').value, password: $('auth-password').value }
          : {
              full_name: $('auth-name').value,
              email: $('auth-email').value,
              password: $('auth-password').value,
              bio: $('auth-bio').value
            };
      const res = await api(state.authMode === 'login' ? '/auth/login' : '/auth/register', {
        method: 'POST',
        body: JSON.stringify(payload)
      });
      localStorage.setItem('skillbarter_token', res.data.token);
      closeModal('modal-auth');
      $('auth-form').reset();
      showToast(res.message);
      await loadPrivateData();
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      btn.disabled = false;
    }
  });

  $('skill-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const availVal = $('skill-available-at').value;
    if (!isValidNextDayOrLater(availVal)) {
      showToast('Invalid date & time! Please choose tomorrow (next day) or a future date.', 'error');
      return;
    }

    const btn = $('skill-submit-btn');
    btn.disabled = true;
    try {
      const res = await api('/skills', {
        method: 'POST',
        body: JSON.stringify({
          title: $('skill-title').value,
          category: $('skill-category').value,
          hourly_rate_credits: Number($('skill-rate').value),
          skill_level: $('skill-level').value,
          mode: $('skill-mode').value,
          available_at: availVal,
          description: $('skill-desc').value
        })
      });
      closeModal('modal-skill');
      $('skill-form').reset();
      showToast(res.message);
      loadSkills();
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      btn.disabled = false;
    }
  });

  $('book-duration').addEventListener('change', updateEscrowPreview);
  $('book-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!state.selectedSkill) return;

    const chosenDateTime = $('book-date').value;
    if (!isValidNextDayOrLater(chosenDateTime)) {
      showToast('Invalid date & time! You can only book for tomorrow (next day) or a future date.', 'error');
      return;
    }

    const btn = $('book-submit-btn');
    btn.disabled = true;
    try {
      const res = await api('/bookings', {
        method: 'POST',
        body: JSON.stringify({
          skill_id: state.selectedSkill.id,
          scheduled_at: chosenDateTime,
          duration_hours: Number($('book-duration').value),
          notes: $('book-notes').value
        })
      });
      closeModal('modal-book');
      showToast(res.message);
      await loadPrivateData();
      switchTab('bookings');
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      btn.disabled = false;
    }
  });

  $('star-picker').addEventListener('click', (e) => {
    if (!e.target.classList.contains('star-btn')) return;
    updateStarPicker(Number(e.target.dataset.value));
  });

  $('review-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!state.reviewBooking) return;
    const btn = $('review-submit-btn');
    btn.disabled = true;
    try {
      const res = await api('/reviews', {
        method: 'POST',
        body: JSON.stringify({
          booking_id: state.reviewBooking.id,
          rating: state.selectedRating,
          comment: $('review-comment').value
        })
      });
      closeModal('modal-review');
      showToast(res.message);
      await Promise.all([loadPrivateData(), loadSkills()]);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      btn.disabled = false;
    }
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      document.querySelectorAll('.modal-backdrop').forEach((m) => m.classList.add('hidden'));
    }
  });

  // Boot
  renderAuthUI();
  loadSkills();
  loadPrivateData();
})();
