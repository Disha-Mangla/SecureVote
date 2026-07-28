// ═══════════════════════════════════════════════════
// 📦 SECUREVOTE — CITIZEN DASHBOARD
// UI Interactions + Voting Logic + API Integration
// ═══════════════════════════════════════════════════

(function () {
  'use strict';

  // ─────────────────────────────────────────────
  // 🔐 AUTH CHECK
  // ─────────────────────────────────────────────

  const token = localStorage.getItem("token");
  const user = JSON.parse(localStorage.getItem("user") || "null");

  if (!token || !user) {
    window.location.href = "/citizen/login";
    return;
  }

  if (user.role !== "citizen") {
    window.location.href = "/admin/dashboard";
    return;
  }

  // ─────────────────────────────────────────────
  // 📦 STATE
  // ─────────────────────────────────────────────

  const state = {
    allElections: [],
    allVotes: [],
    currentTab: "active",
    currentElectionId: null,
    selectedCandidateId: null,
    selectedCandidateData: null,
  };

  // ─────────────────────────────────────────────
  // 🏗️ DOM REFS
  // ─────────────────────────────────────────────

  const DOM = {
    userName: document.getElementById("userName"),
    userAvatar: document.getElementById("userAvatar"),
    userNameDisplay: document.getElementById("userNameDisplay"),
    userIdDisplay: document.getElementById("userIdDisplay"),
    userIdDisplay2: document.getElementById("userIdDisplay2"),
    digiName: document.getElementById("digiName"),
    digiNumber: document.getElementById("digiNumber"),
    logoutBtn: document.getElementById("logoutBtn"),
    logoutBtnDropdown: document.getElementById("logoutBtnDropdown"),
    hamburger: document.getElementById("hamburgerBtn"),
    sidebar: document.getElementById("sidebar"),
    sidebarOverlay: document.getElementById("sidebarOverlay"),
    sidebarNav: document.getElementById("sidebarNav"),
    profileTrigger: document.getElementById("profileTrigger"),
    profileDropdown: document.getElementById("profileDropdown"),
    searchInput: document.getElementById("searchInput"),
    langSelectorBtn: document.getElementById("langSelectorBtn"),
    langDropdown: document.getElementById("langDropdown"),
    notifBtn: document.getElementById("notifBtn"),
    notifDropdown: document.getElementById("notifDropdown"),
    stats: {
      elections: document.getElementById("statElections"),
      votes: document.getElementById("statVotes"),
      verified: document.getElementById("statVerified"),
      memberSince: document.getElementById("statMemberSince"),
    },
    electionsContainer: document.getElementById("electionsContainer"),
    filterBtns: document.querySelectorAll(".elections-filter-btn"),
    filterCounts: {
      active: document.getElementById("filterActiveCount"),
      upcoming: document.getElementById("filterUpcomingCount"),
      completed: document.getElementById("filterCompletedCount"),
    },
    announcements: document.getElementById("announcementsContainer"),
    toast: document.getElementById("toast"),
    // Voting modal
    voteModal: document.getElementById("voteModal"),
    voteStep1: document.getElementById("voteStep1"),
    voteStep2: document.getElementById("voteStep2"),
    voteStep3: document.getElementById("voteStep3"),
    voteModalTitle: document.getElementById("voteModalTitle"),
    voteModalSub: document.getElementById("voteModalSub"),
    candidatesContainer: document.getElementById("candidatesContainer"),
    continueBtn: document.getElementById("continueToConfirmBtn"),
    confirmSymbol: document.getElementById("confirmSymbol"),
    confirmName: document.getElementById("confirmName"),
    confirmParty: document.getElementById("confirmParty"),
    confirmVoteBtn: document.getElementById("confirmVoteBtn"),
    // Results modal
    resultsModal: document.getElementById("resultsModal"),
    resultsModalTitle: document.getElementById("resultsModalTitle"),
    resultsModalSub: document.getElementById("resultsModalSub"),
    resultsContainer: document.getElementById("resultsContainer"),
  };

  // ─────────────────────────────────────────────
  // 🧑‍💻 SET USER INFO
  // ─────────────────────────────────────────────

  function initUserDisplay() {
    const name = user.name || "Citizen";
    const firstLetter = name.charAt(0).toUpperCase();
    const shortId = (user._id || "ID").slice(-6).toUpperCase();

    if (DOM.userName) DOM.userName.textContent = `👋 ${name}`;
    if (DOM.userAvatar) DOM.userAvatar.textContent = firstLetter;
    if (DOM.userNameDisplay) DOM.userNameDisplay.textContent = name;
    if (DOM.userIdDisplay) DOM.userIdDisplay.textContent = `ID: SEC-${shortId}`;
    if (DOM.userIdDisplay2) DOM.userIdDisplay2.textContent = `SEC-${shortId} · Verified Citizen`;
    if (DOM.digiName) DOM.digiName.textContent = name;
    if (DOM.digiNumber) DOM.digiNumber.textContent = `SEC-${shortId}`;
    const heroNameText = document.getElementById("heroNameText");
    if (heroNameText) {
      heroNameText.textContent = name;
    }
  }

  // ─────────────────────────────────────────────
  // 📱 SIDEBAR TOGGLE
  // ─────────────────────────────────────────────

  function openSidebar() {
    DOM.sidebar.classList.add("open");
    if (DOM.sidebarOverlay) DOM.sidebarOverlay.classList.add("open");
    document.body.style.overflow = "hidden";
  }

  function closeSidebar() {
    DOM.sidebar.classList.remove("open");
    if (DOM.sidebarOverlay) DOM.sidebarOverlay.classList.remove("open");
    document.body.style.overflow = "";
  }

  if (DOM.hamburger) {
    DOM.hamburger.addEventListener("click", (e) => {
      e.stopPropagation();
      if (DOM.sidebar.classList.contains("open")) {
        closeSidebar();
      } else {
        openSidebar();
      }
    });
  }

  if (DOM.sidebarOverlay) {
    DOM.sidebarOverlay.addEventListener("click", closeSidebar);
  }

  // Close sidebar with Escape key
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      closeSidebar();
      closeProfileDropdown();
      closeVoteModal();
      closeResultsModal();
    }
  });

  // Close sidebar on nav item click (mobile)
  if (DOM.sidebarNav) {
    DOM.sidebarNav.addEventListener("click", (e) => {
      const item = e.target.closest(".sidebar-nav-item");
      if (item && window.innerWidth <= 1024) {
        closeSidebar();
      }
    });
  }

  // ─────────────────────────────────────────────
  // 👤 PROFILE DROPDOWN
  // ─────────────────────────────────────────────

  function toggleProfileDropdown(e) {
    e.stopPropagation();
    DOM.profileTrigger.classList.toggle("open");
    DOM.profileDropdown.classList.toggle("open");
  }

  function closeProfileDropdown() {
    DOM.profileTrigger.classList.remove("open");
    DOM.profileDropdown.classList.remove("open");
  }

  if (DOM.profileTrigger) {
    DOM.profileTrigger.addEventListener("click", toggleProfileDropdown);
  }

  // Close dropdown on outside click
  document.addEventListener("click", (e) => {
    if (!e.target.closest(".profile-dropdown")) {
      closeProfileDropdown();
    }
  });

  // ─────────────────────────────────────────────
  // 🚪 LOGOUT
  // ─────────────────────────────────────────────

  function handleLogout(e) {
    e.preventDefault();
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    window.location.href = "/";
  }

  if (DOM.logoutBtn) {
    DOM.logoutBtn.addEventListener("click", handleLogout);
  }

  if (DOM.logoutBtnDropdown) {
    DOM.logoutBtnDropdown.addEventListener("click", handleLogout);
  }

  // ─────────────────────────────────────────────
  // 🔍 SEARCH
  // ─────────────────────────────────────────────

  if (DOM.searchInput) {
    DOM.searchInput.addEventListener("input", (e) => {
      const query = e.target.value.toLowerCase().trim();
      filterElectionsBySearch(query);
    });
  }

  function filterElectionsBySearch(query) {
    if (!query) {
      // Clear search — restore filter buttons and normal tab view
      DOM.filterBtns.forEach(btn => {
        btn.classList.toggle("active", btn.dataset.filter === state.currentTab);
      });
      renderElections(state.currentTab);
      return;
    }
    // Deactivate all filter buttons when searching
    DOM.filterBtns.forEach(btn => btn.classList.remove("active"));
    const filtered = state.allElections.filter((el) =>
      el.title.toLowerCase().includes(query) ||
      (el.description && el.description.toLowerCase().includes(query))
    );
    renderElectionItems(filtered);
  }

  // ─────────────────────────────────────────────
  // 🌐 LANGUAGE SELECTOR
  // ─────────────────────────────────────────────

  function toggleLangDropdown(e) {
    e.stopPropagation();
    DOM.langDropdown.classList.toggle("open");
    // Close notif dropdown if open
    DOM.notifDropdown.classList.remove("open");
  }

  function closeLangDropdown() {
    DOM.langDropdown.classList.remove("open");
  }

  if (DOM.langSelectorBtn) {
    DOM.langSelectorBtn.addEventListener("click", toggleLangDropdown);
  }

  // Language option selection
  document.querySelectorAll(".lang-option").forEach(opt => {
    opt.addEventListener("click", function (e) {
      e.stopPropagation();
      const lang = this.dataset.lang;
      const label = this.textContent.trim();
      // Update active state
      document.querySelectorAll(".lang-option").forEach(o => o.classList.remove("active"));
      this.classList.add("active");
      // Update displayed language
      const currentLang = document.getElementById("currentLang");
      if (currentLang) currentLang.textContent = label.replace(/^[\w\d]+\s/, "");
      closeLangDropdown();
      showToast(`🌐 Language changed to ${label}`, "info");
    });
  });

  // ─────────────────────────────────────────────
  // 🔔 NOTIFICATIONS
  // ─────────────────────────────────────────────

  function toggleNotifDropdown(e) {
    e.stopPropagation();
    DOM.notifDropdown.classList.toggle("open");
    // Close lang dropdown if open
    DOM.langDropdown.classList.remove("open");
  }

  function closeNotifDropdown() {
    DOM.notifDropdown.classList.remove("open");
  }

  if (DOM.notifBtn) {
    DOM.notifBtn.addEventListener("click", toggleNotifDropdown);
  }

  // Mark all notifications as read
  window.markNotifsRead = function () {
    document.querySelectorAll(".notif-item.unread").forEach(item => {
      item.classList.remove("unread");
      const dot = item.querySelector(".notif-dot");
      if (dot) dot.style.visibility = "hidden";
    });
    const badge = document.getElementById("notifBadge");
    if (badge) {
      badge.textContent = "0";
      badge.style.display = "none";
    }
    showToast("📬 All notifications marked as read", "info");
  };

  // Close dropdowns on outside click
  document.addEventListener("click", (e) => {
    if (!e.target.closest(".lang-selector-wrap")) {
      closeLangDropdown();
    }
    if (!e.target.closest(".notif-wrap")) {
      closeNotifDropdown();
    }
  });

  // Close dropdowns on Escape
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      closeLangDropdown();
      closeNotifDropdown();
    }
  });

  // ─────────────────────────────────────────────
  // 🌐 API HELPER
  // ─────────────────────────────────────────────

  async function apiCall(url, options = {}) {
    const headers = {
      "Content-Type": "application/json",
      ...options.headers,
      Authorization: `Bearer ${token}`,
    };

    const response = await fetch(url, { ...options, headers });

    let data;
    try {
      data = await response.json();
    } catch {
      data = { message: "Unexpected server response" };
    }

    if (!response.ok) {
      throw new Error(data.message || "Something went wrong");
    }

    return data;
  }

  // ─────────────────────────────────────────────
  // 🍞 TOAST NOTIFICATIONS
  // ─────────────────────────────────────────────

  function showToast(message, type = "success") {
    if (!DOM.toast) return;
    DOM.toast.textContent = message;
    DOM.toast.className = "toast " + type;
    DOM.toast.classList.add("show");
    clearTimeout(DOM.toast._timeout);
    DOM.toast._timeout = setTimeout(() => {
      DOM.toast.classList.remove("show");
    }, 3500);
  }

  // ─────────────────────────────────────────────
  // ⏳ LOADING / EMPTY STATES
  // ─────────────────────────────────────────────

  function renderLoading(container) {
    container.innerHTML = `
      <div class="loading-state">
        <i class="fa-solid fa-spinner fa-pulse"></i>
        <p>Loading...</p>
      </div>`;
  }

  function renderEmpty(container, icon, title, message) {
    container.innerHTML = `
      <div class="empty-state">
        <i class="${icon}"></i>
        <h3>${title}</h3>
        <p>${message}</p>
      </div>`;
  }

  // ─────────────────────────────────────────────
  // 📋 SAMPLE ELECTION CARDS (fallback when no data)
  // ─────────────────────────────────────────────

  function getSampleElections() {
    const now = new Date();
    const liveEnd = new Date(now);
    liveEnd.setDate(liveEnd.getDate() + 14);

    const upcomingStart = new Date(now);
    upcomingStart.setDate(upcomingStart.getDate() + 30);
    const upcomingEnd = new Date(upcomingStart);
    upcomingEnd.setDate(upcomingEnd.getDate() + 7);

    return [
      {
        _id: "sample-live-001",
        title: "2024 General Election — Lok Sabha",
        description: "Vote for the next Member of Parliament from your constituency. Make your voice heard in shaping the nation's future.",
        startDate: new Date(now.getTime() - 86400000 * 3).toISOString(),
        endDate: liveEnd.toISOString(),
        status: "active",
        candidates: []
      },
      {
        _id: "sample-upcoming-001",
        title: "State Legislative Assembly Election",
        description: "Upcoming elections for the State Legislative Assembly. Review candidate manifestos before casting your vote.",
        startDate: upcomingStart.toISOString(),
        endDate: upcomingEnd.toISOString(),
        status: "upcoming",
        candidates: []
      },
    ];
  }

  // ─────────────────────────────────────────────
  // 🔄 LOAD ALL DATA
  // ─────────────────────────────────────────────

  async function loadDashboard() {
    const container = DOM.electionsContainer;

    try {
      const [electionsData, votesData] = await Promise.all([
        apiCall("/api/elections"),
        apiCall("/api/votes/mine"),
      ]);

      state.allElections = electionsData.elections || [];
      state.allVotes = votesData.votes || [];

      // Fall back to sample data if API returned no elections
      if (state.allElections.length === 0) {
        state.allElections = getSampleElections();
      }

      renderStats();
      updateFilterCounts();
      renderElections(state.currentTab);
      renderAnnouncements();

    } catch (error) {
      // Use sample data on API failure so dashboard always looks populated
      state.allElections = getSampleElections();
      state.allVotes = [];

      renderStats();
      updateFilterCounts();
      renderElections(state.currentTab);
      renderAnnouncements();

      // Quietly notify the user
      showToast("⚠️ Using sample data — server unavailable", "info");
    }
  }

  // ─────────────────────────────────────────────
  // 📊 STATS
  // ─────────────────────────────────────────────

  function renderStats() {
    const now = new Date();
    const active = state.allElections.filter(e =>
      new Date(e.startDate) <= now && new Date(e.endDate) >= now
    ).length;
    const voted = state.allVotes.length;
    const totalElections = state.allElections.length;

    if (DOM.stats.elections) DOM.stats.elections.textContent = totalElections;
    if (DOM.stats.votes) DOM.stats.votes.textContent = voted;
    if (DOM.stats.verified) DOM.stats.verified.textContent = "Verified";

    // Member since — from user.createdAt or account creation
    const created = user.createdAt || new Date().toISOString();
    const memberSince = new Date(created);
    const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    const memberStr = `${months[memberSince.getMonth()]} ${memberSince.getFullYear()}`;
    if (DOM.stats.memberSince) DOM.stats.memberSince.textContent = memberStr;
  }

  // ─────────────────────────────────────────────
  // 🔘 FILTER COUNTS
  // ─────────────────────────────────────────────

  function updateFilterCounts() {
    const now = new Date();
    const active = state.allElections.filter(e =>
      new Date(e.startDate) <= now && new Date(e.endDate) >= now
    ).length;
    const upcoming = state.allElections.filter(e => new Date(e.startDate) > now).length;
    const completed = state.allElections.filter(e => new Date(e.endDate) < now).length;

    if (DOM.filterCounts.active) DOM.filterCounts.active.textContent = active;
    if (DOM.filterCounts.upcoming) DOM.filterCounts.upcoming.textContent = upcoming;
    if (DOM.filterCounts.completed) DOM.filterCounts.completed.textContent = completed;
  }

  // ─────────────────────────────────────────────
  // 📋 RENDER ELECTIONS
  // ─────────────────────────────────────────────

  function getVotedElectionIds() {
    const voted = {};
    state.allVotes.forEach(v => {
      voted[v.election?._id || v.election] = v;
    });
    return voted;
  }

  function filterElections(tab) {
    const now = new Date();
    switch (tab) {
      case "active":
        return state.allElections.filter(e =>
          new Date(e.startDate) <= now && new Date(e.endDate) >= now
        );
      case "upcoming":
        return state.allElections.filter(e => new Date(e.startDate) > now);
      case "completed":
        return state.allElections.filter(e => new Date(e.endDate) < now);
      default:
        return [...state.allElections];
    }
  }

  function renderElections(tab) {
    state.currentTab = tab;

    // Update filter button active state
    DOM.filterBtns.forEach(btn => {
      btn.classList.toggle("active", btn.dataset.filter === tab);
    });

    const filtered = filterElections(tab);
    renderElectionItems(filtered);
  }

  function renderElectionItems(elections) {
    const container = DOM.electionsContainer;
    const votedMap = getVotedElectionIds();

    if (elections.length === 0) {
      renderEmpty(container, "fa-solid fa-inbox", "No elections", "No elections match this filter.");
      return;
    }

    let html = "";
    elections.forEach(election => {
      const now = new Date();
      const startDate = new Date(election.startDate);
      const endDate = new Date(election.endDate);
      const totalMs = endDate - startDate;
      const elapsedMs = now - startDate;
      const progressPct = totalMs > 0 ? Math.min(Math.max(Math.round((elapsedMs / totalMs) * 100), 0), 100) : 0;

      const isActive = startDate <= now && endDate >= now;
      const isUpcoming = startDate > now;
      const isCompleted = endDate < now;

      const statusLabel = isActive ? "Live" : isUpcoming ? "Upcoming" : "Completed";
      const statusClass = isActive ? "live" : isUpcoming ? "upcoming" : "completed";
      const votedInfo = votedMap[election._id];

      const startStr = startDate.toLocaleString("en-IN", {
        day: "numeric", month: "short", year: "numeric",
      });
      const endStr = endDate.toLocaleString("en-IN", {
        day: "numeric", month: "short", year: "numeric",
      });

      // Build action button
      let actionHtml = "";
      if (votedInfo) {
        const votedDate = new Date(votedInfo.createdAt).toLocaleDateString("en-IN", {
          day: "numeric", month: "short",
        });
        actionHtml = `<span class="eci-btn-voted"><i class="fa-solid fa-check-circle"></i> Voted ${votedDate}</span>`;
      } else if (isActive) {
        actionHtml = `
          <button class="eci-btn-primary" onclick="event.stopPropagation(); window.openVoteModal('${election._id}')">
            <i class="fa-solid fa-vote-yea"></i> Vote Now
            <i class="fa-solid fa-arrow-right" style="font-size:11px;"></i>
          </button>`;
      } else if (isUpcoming) {
        actionHtml = `
          <button class="eci-btn-primary" onclick="event.stopPropagation(); showToast('📋 Election details coming soon', 'info')">
            <i class="fa-regular fa-eye"></i> View Details
            <i class="fa-solid fa-arrow-right" style="font-size:11px;"></i>
          </button>`;
      } else {
        actionHtml = `
          <button class="eci-btn-primary" onclick="event.stopPropagation(); window.openResultsModal('${election._id}')">
            <i class="fa-solid fa-chart-bar"></i> View Results
          </button>`;
      }

      // Secondary action
      let secondaryHtml = "";
      if (isActive && !votedInfo) {
        secondaryHtml = `<button class="eci-btn-secondary" onclick="event.stopPropagation(); showToast('ℹ️ Election details coming soon', 'info')">
          <i class="fa-regular fa-eye"></i> Details
        </button>`;
      } else if (isCompleted) {
        secondaryHtml = `<button class="eci-btn-secondary" onclick="event.stopPropagation(); showToast('ℹ️ Election details coming soon', 'info')">
          <i class="fa-regular fa-eye"></i> Details
        </button>`;
      }

      // Progress label
      let progressLabel = "";
      if (isActive) {
        progressLabel = `${progressPct}% of voting period elapsed`;
      } else if (isUpcoming) {
        progressLabel = `Starts ${startStr}`;
      } else {
        progressLabel = `Ended ${endStr} · 100% complete`;
      }

      html += `
        <div class="eci-card" onclick="${isActive && !votedInfo ? `window.openVoteModal('${election._id}')` : isCompleted ? `window.openResultsModal('${election._id}')` : ''}">
          <div class="eci-header">
            <span class="eci-badge ${statusClass}">${statusLabel}</span>
            <span class="eci-date"><i class="fa-regular fa-calendar"></i> ${startStr}</span>
          </div>
          <h4 class="eci-title">${election.title}</h4>
          ${election.description ? `<p class="eci-desc">${election.description}</p>` : ''}
          <div class="eci-meta">
            <span class="eci-meta-item">
              <i class="fa-regular fa-calendar-check"></i>
              Voting Deadline: <strong>${endStr}</strong>
            </span>
            ${votedInfo ? `
              <span class="eci-meta-item">
                <i class="fa-solid fa-check-circle" style="color:var(--info);"></i>
                Voted on <strong>${new Date(votedInfo.createdAt).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}</strong>
              </span>` : ''}
          </div>
          <div class="eci-progress">
            <div class="eci-progress-bar">
              <div class="eci-progress-fill ${statusClass}" style="width:${isUpcoming ? 0 : isCompleted ? 100 : progressPct}%;"></div>
            </div>
            <div class="eci-progress-label">
              <span>${progressLabel}</span>
              ${isActive ? `<span class="progress-pct">${progressPct}%</span>` : ''}
            </div>
          </div>
          <div class="eci-action">
            ${actionHtml}
            ${secondaryHtml}
          </div>
        </div>`;
    });

    container.innerHTML = html;
  }

  // ─────────────────────────────────────────────
  // 🔘 FILTER CLICK HANDLING
  // ─────────────────────────────────────────────

  DOM.filterBtns.forEach(btn => {
    btn.addEventListener("click", () => {
      // Clear search input when clicking a filter
      if (DOM.searchInput) DOM.searchInput.value = "";
      renderElections(btn.dataset.filter);
    });
  });

  // ─────────────────────────────────────────────
  // 📢 RENDER ANNOUNCEMENTS — Premium Card
  // 24px radius | 28px padding | Slide hover | NEW badge
  // ─────────────────────────────────────────────

  function renderAnnouncements() {
    if (!DOM.announcements) return;

    const now = new Date();
    const todayStr = now.toLocaleDateString("en-IN", {
      day: "numeric", month: "short", year: "numeric",
    });

    const activeCount = state.allElections.filter(e =>
      new Date(e.startDate) <= now && new Date(e.endDate) >= now
    ).length;
    const upcomingCount = state.allElections.filter(e => new Date(e.startDate) > now).length;
    const votedCount = state.allVotes.length;

    // Always render 3 announcement items with distinct colors
    const announcements = [
      {
        icon: "fa-solid fa-bullhorn",
        iconClass: "alert",
        title: activeCount > 0
          ? `${activeCount} Election${activeCount > 1 ? 's' : ''} ${activeCount > 1 ? 'are' : 'is'} Live Now`
          : "No Live Elections Currently",
        desc: activeCount > 0
          ? "Your vote matters! Make your voice heard in the ongoing elections."
          : "Stay tuned — upcoming elections will be announced here.",
        date: `Just now · ${todayStr}`,
        isNew: activeCount > 0,
      },
      {
        icon: "fa-solid fa-clock",
        iconClass: "warning",
        title: upcomingCount > 0
          ? `${upcomingCount} Upcoming Election${upcomingCount > 1 ? 's' : ''}`
          : "No Upcoming Elections Scheduled",
        desc: upcomingCount > 0
          ? "Stay prepared. Review candidates and election details before voting opens."
          : "New elections will be scheduled soon. Check back regularly.",
        date: todayStr,
        isNew: activeCount === 0 && upcomingCount > 0,
      },
      {
        icon: "fa-solid fa-shield-halved",
        iconClass: "update",
        title: votedCount > 0
          ? `You've voted in ${votedCount} election${votedCount > 1 ? 's' : ''}`
          : "SecureVote Platform Update",
        desc: votedCount > 0
          ? "Thank you for participating in democracy! Your voice shapes the nation."
          : "Your data is protected with end-to-end encryption. Vote with confidence.",
        date: votedCount > 0 ? todayStr : `System · ${todayStr}`,
        isNew: false,
      },
    ];

    let html = "";
    announcements.forEach((a, i) => {
      const newBadge = a.isNew ? `<span class="announcement-new-badge"><i class="fa-solid fa-bolt"></i> NEW</span>` : "";
      html += `
        <div class="announcement-item" onclick="showToast('📬 Announcement details coming soon', 'info')">
          <div class="announcement-icon ${a.iconClass}"><i class="${a.icon}"></i></div>
          <div class="announcement-content">
            <div class="ann-title-row">
              <h4>${a.title}</h4>
              ${newBadge}
            </div>
            <p>${a.desc}</p>
            <div class="announcement-date"><i class="fa-regular fa-clock"></i> ${a.date}</div>
          </div>
        </div>
        ${i < announcements.length - 1 ? '<div class="announcement-divider"></div>' : ''}`;
    });

    DOM.announcements.innerHTML = html;
  }

  // ──────────────────────────────────────────────────────────
  // 🗳️ VOTING MODAL (3-STEP FLOW)
  // ──────────────────────────────────────────────────────────

  async function openVoteModal(electionId) {
    state.currentElectionId = electionId;
    state.selectedCandidateId = null;
    state.selectedCandidateData = null;

    // If this is a sample election, show a friendly message instead
    if (electionId.startsWith("sample-")) {
      showToast("📋 Sample election — voting is not available in demo mode", "info");
      return;
    }

    // Reset to step 1
    DOM.voteStep1.style.display = "block";
    DOM.voteStep2.style.display = "none";
    DOM.voteStep3.style.display = "none";
    DOM.continueBtn.disabled = true;

    const election = state.allElections.find(e => e._id === electionId);
    DOM.voteModalTitle.textContent = election ? election.title : "Election";
    DOM.voteModalSub.textContent = "Select your candidate and cast your vote securely.";

    // ✅ Check voter eligibility first
    try {
      const eligibilityData = await apiCall(`/api/analytics/eligibility/${electionId}`);

      if (!eligibilityData.eligible) {
        // Show eligibility issues
        let issuesHtml = eligibilityData.issues.map(issue =>
          `<div style="padding:8px 12px; margin-bottom:6px; background:#FEE2E2; border-radius:10px; color:#DC2626; font-size:13px;">
            <i class="fa-solid fa-circle-exclamation"></i> ${issue}
          </div>`
        ).join("");

        DOM.candidatesContainer.innerHTML = `
          <div class="empty-state" style="padding:10px 0;">
            <i class="fa-solid fa-shield-halved" style="font-size:2.5rem; color:#DC2626;"></i>
            <h3 style="color:#DC2626; font-size:16px;">Cannot Vote</h3>
            ${issuesHtml}
            <p style="font-size:12px; color:#999; margin-top:10px;">Please contact the Election Commission if you believe this is an error.</p>
          </div>
        `;

        DOM.voteModal.classList.add("active");
        return;
      }
    } catch (error) {
      // Eligibility check failed — still allow voting (fallback)
      console.warn("Eligibility check failed:", error.message);
    }

    DOM.voteModal.classList.add("active");

    // Load candidates
    try {
      const data = await apiCall(`/api/elections/${electionId}/candidates`);
      const candidates = data.candidates || [];

      if (candidates.length === 0) {
        renderEmpty(DOM.candidatesContainer, "fa-solid fa-user-slash", "No candidates", "This election has no candidates yet.");
        return;
      }

      let html = "";
      candidates.forEach(c => {
        const safeName = c.name.replace(/'/g, "\\'");
        const safeParty = (c.party || "Independent").replace(/'/g, "\\'");
        html += `
          <div class="candidate-option" data-id="${c._id}" data-name="${safeName}" data-party="${safeParty}" data-symbol="${c.symbol || '📋'}">
            <div class="cand-symbol">${c.symbol || '📋'}</div>
            <div class="cand-info">
              <h4>${c.name}</h4>
              <p>${c.party || "Independent"}${c.description ? ` — ${c.description}` : ""}</p>
            </div>
            <div class="cand-radio"></div>
          </div>`;
      });

      DOM.candidatesContainer.innerHTML = html;

      // Add click handlers
      DOM.candidatesContainer.querySelectorAll(".candidate-option").forEach(el => {
        el.addEventListener("click", function () {
          selectCandidate(this.dataset.id, this.dataset.name, this.dataset.party, this.dataset.symbol);
        });
      });

    } catch (error) {
      renderEmpty(DOM.candidatesContainer, "fa-solid fa-triangle-exclamation", "Failed to load", error.message);
    }
  }

  function closeVoteModal() {
    DOM.voteModal.classList.remove("active");
    state.currentElectionId = null;
    state.selectedCandidateId = null;
    state.selectedCandidateData = null;
    loadDashboard();
  }

  function selectCandidate(id, name, party, symbol) {
    DOM.candidatesContainer.querySelectorAll(".candidate-option").forEach(el => {
      el.classList.remove("selected");
    });

    const target = DOM.candidatesContainer.querySelector(`.candidate-option[data-id="${id}"]`);
    if (target) target.classList.add("selected");

    state.selectedCandidateId = id;
    state.selectedCandidateData = { name, party, symbol };
    DOM.continueBtn.disabled = false;
  }

  function showConfirmStep() {
    if (!state.selectedCandidateData) return;

    DOM.voteStep1.style.display = "none";
    DOM.voteStep2.style.display = "block";

    DOM.confirmSymbol.textContent = state.selectedCandidateData.symbol;
    DOM.confirmName.textContent = state.selectedCandidateData.name;
    DOM.confirmParty.textContent = state.selectedCandidateData.party || "Independent";
  }

  function showSelectStep() {
    DOM.voteStep2.style.display = "none";
    DOM.voteStep1.style.display = "block";
  }

  async function castVote() {
    if (!state.currentElectionId || !state.selectedCandidateId) return;

    const btn = DOM.confirmVoteBtn;
    btn.disabled = true;
    btn.innerHTML = '<i class="fa-solid fa-spinner fa-pulse"></i> Casting Vote...';

    try {
      await apiCall(`/api/elections/${state.currentElectionId}/vote`, {
        method: "POST",
        body: JSON.stringify({ candidateId: state.selectedCandidateId }),
      });

      DOM.voteStep2.style.display = "none";
      DOM.voteStep3.style.display = "block";
      showToast("✅ Your vote has been cast successfully!");

    } catch (error) {
      showToast("❌ " + error.message, "error");
      btn.disabled = false;
      btn.innerHTML = '<i class="fa-solid fa-check"></i> Confirm Vote';
    }
  }

  // ──────────────────────────────────────────────────────────
  // 📊 RESULTS MODAL
  // ──────────────────────────────────────────────────────────

  async function openResultsModal(electionId) {
    DOM.resultsModal.classList.add("active");
    renderLoading(DOM.resultsContainer);

    // Set export button
    const exportBtn = document.getElementById("citizenExportResultsBtn");
    if (exportBtn) {
      exportBtn.href = `/api/exports/results/${electionId}`;
      exportBtn.style.display = "inline-flex";
    }

    try {
      const data = await apiCall(`/api/elections/${electionId}/results`);

      DOM.resultsModalTitle.textContent = `📊 ${data.election.title}`;
      DOM.resultsModalSub.textContent =
        `Status: ${data.election.status} · Total votes: ${data.totalVotes}`;

      let html = "";

      if (data.winner && data.totalVotes > 0) {
        html += `
          <div class="winner-announce">
            <div class="crown">👑</div>
            <h4>🏆 ${data.winner.name} is leading!</h4>
          </div>`;
      }

      data.results.forEach(r => {
        const isWinner = data.winner && r._id === data.winner._id;
        const isUserVote = data.userVoted === r._id;
        const barWidth = Math.max(r.percentage, 2);

        html += `
          <div class="result-bar ${isWinner ? 'winner' : ''}">
            <div class="rb-symbol">${r.symbol || '📋'}</div>
            <div class="rb-info">
              <h4>${r.name} ${isUserVote ? '✓' : ''}</h4>
              <p>${r.party || "Independent"}</p>
            </div>
            <div class="rb-track">
              <div class="bar-bg">
                <div class="bar-fill" style="width:${barWidth}%;"></div>
              </div>
            </div>
            <div class="rb-votes">
              <div class="votes-num">${r.votes}</div>
              <div class="votes-pct">${r.percentage}%</div>
            </div>
          </div>`;
      });

      if (data.totalVotes === 0) {
        renderEmpty(DOM.resultsContainer, "fa-solid fa-chart-simple", "No votes yet", "Be the first to vote!");
        return;
      }

      html += `
        <div class="results-summary">
          <strong>${data.totalVotes}</strong> total vote${data.totalVotes !== 1 ? 's' : ''} cast
        </div>`;

      DOM.resultsContainer.innerHTML = html;

    } catch (error) {
      renderEmpty(DOM.resultsContainer, "fa-solid fa-triangle-exclamation", "Failed to load", error.message);
    }
  }

  function closeResultsModal() {
    DOM.resultsModal.classList.remove("active");
    loadDashboard();
  }

  // ─────────────────────────────────────────────
  // 🌐 EXPOSE FUNCTIONS TO GLOBAL SCOPE
  //     (for inline onclick handlers)
  // ─────────────────────────────────────────────

  window.openVoteModal = openVoteModal;
  window.closeVoteModal = closeVoteModal;
  window.showConfirmStep = showConfirmStep;
  window.showSelectStep = showSelectStep;
  window.castVote = castVote;
  window.openResultsModal = openResultsModal;
  window.closeResultsModal = closeResultsModal;
  window.loadDashboard = loadDashboard;
  window.showToast = showToast;

  // ─────────────────────────────────────────────
  // 🚀 INIT
  // ─────────────────────────────────────────────

  initUserDisplay();
  loadDashboard();

  // Auto-refresh every 30 seconds
  setInterval(loadDashboard, 30000);

})();
