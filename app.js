(() => {
  "use strict";

  const CONFIG = window.UPTOGROW_CONFIG || {};
  const SITE_URL = "https://uptogrow.my.id";
  const hasConfig = Boolean(
    CONFIG.SUPABASE_URL &&
    CONFIG.SUPABASE_ANON_KEY &&
    !CONFIG.SUPABASE_URL.includes("YOUR_PROJECT") &&
    !CONFIG.SUPABASE_ANON_KEY.includes("YOUR_SUPABASE")
  );

  const supabaseClient = hasConfig
    ? window.supabase.createClient(CONFIG.SUPABASE_URL, CONFIG.SUPABASE_ANON_KEY, {
        auth: {
          persistSession: true,
          autoRefreshToken: true,
          detectSessionInUrl: true,
          flowType: "pkce"
        }
      })
    : null;

  const $ = (id) => document.getElementById(id);
  let authMode = "login";
  let recoveryMode = false;

  $("year").textContent = new Date().getFullYear();

  function showMessage(element, message, isError = false) {
    element.textContent = message;
    element.classList.remove("hidden", "error");
    if (isError) element.classList.add("error");
  }

  function hideMessage(element) {
    element.classList.add("hidden");
    element.textContent = "";
    element.classList.remove("error");
  }

  function setAuthMode(mode) {
    authMode = mode;
    const isRegister = mode === "register";

    $("kicker").textContent = isRegister ? "START YOUR JOURNEY" : "WELCOME BACK";
    $("title").textContent = isRegister ? "Create your space." : "Sign in to grow.";
    $("subtitle").textContent = isRegister
      ? "Set up your UPTOGROW account."
      : "Your next step is waiting.";
    $("submit").textContent = isRegister ? "Create account ↗" : "Sign in ↗";
    $("forgot").style.display = isRegister ? "none" : "inline";
    $("switch").innerHTML = isRegister
      ? 'Already have an account? <button class="link" data-view="login">Sign in</button>'
      : 'New to UPTOGROW? <button class="link" data-view="register">Create an account</button>';
    hideMessage($("message"));
  }

  function openAuth(mode) {
    setAuthMode(mode);
    $("modal").classList.remove("hidden");
  }

  function closeAuth() {
    $("modal").classList.add("hidden");
  }

  function showLanding() {
    recoveryMode = false;
    $("recovery").classList.add("hidden");
    $("dashboard").classList.add("hidden");
    document.querySelector("main").classList.remove("hidden");
    document.querySelector("footer").classList.remove("hidden");
    document.querySelector(".topbar").classList.remove("hidden");
  }

  function showDashboard(user) {
    if (!user) return;
    recoveryMode = false;
    closeAuth();
    $("recovery").classList.add("hidden");
    document.querySelector("main").classList.add("hidden");
    document.querySelector("footer").classList.add("hidden");
    document.querySelector(".topbar").classList.add("hidden");
    $("dashboard").classList.remove("hidden");

    const email = user.email || "Email tidak tersedia";
    const name = user.user_metadata?.full_name ||
      user.user_metadata?.name ||
      email.split("@")[0] || "Grower";

    $("userName").textContent = name;
    $("userEmail").textContent = email;
    $("dashEmail").textContent = email;
    $("avatar").textContent = name.charAt(0).toUpperCase();
  }

  function showRecovery() {
    recoveryMode = true;
    closeAuth();
    $("dashboard").classList.add("hidden");
    document.querySelector("main").classList.add("hidden");
    document.querySelector("footer").classList.add("hidden");
    document.querySelector(".topbar").classList.add("hidden");
    $("recovery").classList.remove("hidden");
    hideMessage($("recoveryMessage"));
  }

  // Navigation and modal controls
  document.addEventListener("click", (event) => {
    const trigger = event.target.closest("[data-view]");
    if (trigger) {
      event.preventDefault();
      openAuth(trigger.dataset.view);
    }
  });

  $("close").addEventListener("click", closeAuth);
  $("modal").addEventListener("click", (event) => {
    if (event.target === $("modal")) closeAuth();
  });
  $("mobile").addEventListener("click", () => $("nav").classList.toggle("open"));

  // Google OAuth
  $("google").addEventListener("click", async () => {
    if (!supabaseClient) {
      return showMessage($("message"), "Periksa SUPABASE_URL dan SUPABASE_ANON_KEY di config.js.", true);
    }
    const { error } = await supabaseClient.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: SITE_URL }
    });
    if (error) showMessage($("message"), error.message, true);
  });

  // Email sign-up and sign-in
  $("form").addEventListener("submit", async (event) => {
    event.preventDefault();
    if (!supabaseClient) {
      return showMessage($("message"), "Supabase belum dikonfigurasi. Periksa config.js.", true);
    }

    const email = $("email").value.trim();
    const password = $("password").value;
    const submit = $("submit");
    submit.disabled = true;
    submit.textContent = "Please wait...";
    hideMessage($("message"));

    try {
      if (authMode === "register") {
        const { data, error } = await supabaseClient.auth.signUp({
          email,
          password,
          options: { emailRedirectTo: SITE_URL }
        });
        if (error) throw error;

        if (data.session && data.user) {
          showDashboard(data.user);
        } else {
          showMessage($("message"), "Registrasi berhasil. Periksa inbox atau folder Spam untuk mengonfirmasi email sebelum login.");
        }
      } else {
        const { data, error } = await supabaseClient.auth.signInWithPassword({ email, password });
        if (error) throw error;
        if (data.user) showDashboard(data.user);
      }
    } catch (error) {
      showMessage($("message"), error.message || "Terjadi kesalahan. Silakan coba lagi.", true);
    } finally {
      submit.disabled = false;
      submit.textContent = authMode === "register" ? "Create account ↗" : "Sign in ↗";
    }
  });

  // Request password reset email
  $("forgot").addEventListener("click", async () => {
    if (!supabaseClient) {
      return showMessage($("message"), "Supabase belum dikonfigurasi. Periksa config.js.", true);
    }
    const email = $("email").value.trim();
    if (!email) return showMessage($("message"), "Masukkan alamat email terlebih dahulu.", true);

    const button = $("forgot");
    button.disabled = true;
    try {
      const { error } = await supabaseClient.auth.resetPasswordForEmail(email, {
        redirectTo: SITE_URL
      });
      if (error) throw error;
      showMessage($("message"), "Jika alamat email terdaftar, instruksi reset password akan dikirim. Periksa inbox dan folder Spam.");
    } catch (error) {
      showMessage($("message"), error.message || "Gagal mengirim permintaan reset password.", true);
    } finally {
      button.disabled = false;
    }
  });

  // Set a new password after clicking the recovery email link
  $("recoveryForm").addEventListener("submit", async (event) => {
    event.preventDefault();
    if (!supabaseClient) {
      return showMessage($("recoveryMessage"), "Supabase belum dikonfigurasi. Periksa config.js.", true);
    }

    const password = $("newPassword").value;
    const confirm = $("confirmPassword").value;
    if (password.length < 8) {
      return showMessage($("recoveryMessage"), "Password baru minimal 8 karakter.", true);
    }
    if (password !== confirm) {
      return showMessage($("recoveryMessage"), "Konfirmasi password tidak sama.", true);
    }

    const button = $("savePassword");
    button.disabled = true;
    button.textContent = "Saving...";
    try {
      const { data, error } = await supabaseClient.auth.updateUser({ password });
      if (error) throw error;
      $("recoveryForm").reset();
      showMessage($("recoveryMessage"), "Password berhasil diperbarui. Kamu sekarang sudah login.");
      if (data.user) setTimeout(() => showDashboard(data.user), 1200);
    } catch (error) {
      showMessage($("recoveryMessage"), error.message || "Gagal memperbarui password. Minta tautan reset baru.", true);
    } finally {
      button.disabled = false;
      button.textContent = "Save new password ↗";
    }
  });

  // Sign out
  $("logout").addEventListener("click", async () => {
    if (!supabaseClient) return showLanding();
    const { error } = await supabaseClient.auth.signOut();
    if (error) return alert(error.message);
    showLanding();
  });

  // Supabase session and auth events
  if (!supabaseClient) {
    console.warn("UPTOGROW: Supabase config is missing.");
    return;
  }

  supabaseClient.auth.onAuthStateChange((event, session) => {
    if (event === "PASSWORD_RECOVERY") {
      showRecovery();
      return;
    }
    if (session?.user) {
      if (!recoveryMode) showDashboard(session.user);
      return;
    }
    if (event === "SIGNED_OUT") showLanding();
  });

  supabaseClient.auth.getSession().then(({ data, error }) => {
    if (error) {
      console.error("Unable to restore session:", error.message);
      return;
    }
    // Recovery event takes priority over the ordinary dashboard.
    if (!recoveryMode && data.session?.user) showDashboard(data.session.user);
  });
})();
