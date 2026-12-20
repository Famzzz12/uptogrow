
(() => {
  const c = window.UPTOGROW_CONFIG || {};

  // Domain utama UPTOGROW
  const SITE_URL = "https://uptogrow.my.id";

  const ready =
    c.SUPABASE_URL &&
    c.SUPABASE_ANON_KEY &&
    !c.SUPABASE_URL.includes("UPTOGROW") &&
    !c.SUPABASE_ANON_KEY.includes("YOUR_SUPABASE");

  const sb = ready
    ? window.supabase.createClient(
        c.SUPABASE_URL,
        c.SUPABASE_ANON_KEY,
        {
          auth: {
            persistSession: true,
            autoRefreshToken: true,
            detectSessionInUrl: true
          }
        }
      )
    : null;

  const $ = id => document.getElementById(id);

  let mode = "login";

  $("year").textContent = new Date().getFullYear();

  // Tampilkan pesan
  function msg(message, error = false) {
    $("message").textContent = message;
    $("message").classList.remove("hidden");
    $("message").classList.toggle("error", error);
  }

  // Mode login dan register
  function setMode(m) {
    mode = m;

    const register = m === "register";

    $("kicker").textContent = register
      ? "START YOUR JOURNEY"
      : "WELCOME BACK";

    $("title").textContent = register
      ? "Create your space."
      : "Sign in to grow.";

    $("subtitle").textContent = register
      ? "Set up your UPTOGROW account."
      : "Your next step is waiting.";

    $("submit").textContent = register
      ? "Create account ↗"
      : "Sign in ↗";

    $("forgot").style.display = register
      ? "none"
      : "inline";

    $("switch").innerHTML = register
      ? 'Already have an account? <button class="link" data-view="login">Sign in</button>'
      : 'New to UPTOGROW? <button class="link" data-view="register">Create an account</button>';

    $("message").classList.add("hidden");
  }

  function open(m) {
    setMode(m);
    $("modal").classList.remove("hidden");
  }

  function close() {
    $("modal").classList.add("hidden");
  }

  // Dashboard
  function dashboard(u) {
    close();

    document.querySelector("main").classList.add("hidden");
    document.querySelector("footer").classList.add("hidden");
    document.querySelector(".topbar").classList.add("hidden");

    $("dashboard").classList.remove("hidden");

    const name =
      u.user_metadata?.full_name ||
      u.user_metadata?.name ||
      u.email.split("@")[0];

    $("userName").textContent = name;
    $("userEmail").textContent = u.email;
    $("dashEmail").textContent = u.email;
    $("avatar").textContent = name.charAt(0).toUpperCase();
  }

  function landing() {
    $("dashboard").classList.add("hidden");

    document.querySelector("main").classList.remove("hidden");
    document.querySelector("footer").classList.remove("hidden");
    document.querySelector(".topbar").classList.remove("hidden");
  }

  // Navigasi login/register
  document.addEventListener("click", e => {
    const button = e.target.closest("[data-view]");

    if (button) {
      e.preventDefault();
      open(button.dataset.view);
    }
  });

  $("close").onclick = close;

  $("modal").onclick = e => {
    if (e.target === $("modal")) {
      close();
    }
  };

  $("mobile").onclick = () => {
    $("nav").classList.toggle("open");
  };

  // Google Login
  $("google").onclick = async () => {
    if (!sb) {
      return msg(
        "Supabase belum dikonfigurasi. Periksa config.js.",
        true
      );
    }

    const { error } = await sb.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: SITE_URL
      }
    });

    if (error) {
      msg(error.message, true);
    }
  };

  // Login dan Register dengan email
  $("form").onsubmit = async e => {
    e.preventDefault();

    if (!sb) {
      return msg(
        "Supabase belum dikonfigurasi. Periksa config.js.",
        true
      );
    }

    const email = $("email").value.trim();
    const password = $("password").value;

    $("submit").disabled = true;
    $("submit").textContent = "Please wait...";

    try {
      if (mode === "register") {
        const { data, error } = await sb.auth.signUp({
          email,
          password,
          options: {
            emailRedirectTo: SITE_URL
          }
        });

        if (error) throw error;

        if (data.session && data.user) {
          dashboard(data.user);
        } else {
          msg(
            "Registrasi berhasil. Silakan periksa email dan klik tautan konfirmasi untuk mengaktifkan akun."
          );
        }
      } else {
        const { data, error } =
          await sb.auth.signInWithPassword({
            email,
            password
          });

        if (error) throw error;

        if (data.user) {
          dashboard(data.user);
        }
      }
    } catch (error) {
      msg(error.message || "Terjadi kesalahan.", true);
    } finally {
      $("submit").disabled = false;

      $("submit").textContent =
        mode === "register"
          ? "Create account ↗"
          : "Sign in ↗";
    }
  };

  // Lupa password
  $("forgot").onclick = async () => {
    if (!sb) {
      return msg("Supabase belum dikonfigurasi.", true);
    }

    const email = $("email").value.trim();

    if (!email) {
      return msg("Masukkan email terlebih dahulu.", true);
    }

    const { error } = await sb.auth.resetPasswordForEmail(
      email,
      {
        redirectTo: SITE_URL
      }
    );

    if (error) {
      msg(error.message, true);
    } else {
      msg(
        "Permintaan reset password berhasil dikirim. Periksa inbox email."
      );
    }
  };

  // Logout
  $("logout").onclick = async () => {
    if (sb) {
      const { error } = await sb.auth.signOut();

      if (error) {
        return alert(error.message);
      }
    }

    landing();
  };

  // Periksa session saat website dibuka
  if (sb) {
    sb.auth.getSession().then(({ data, error }) => {
      if (error) {
        console.error("Session error:", error.message);
        return;
      }

      if (data.session?.user) {
        dashboard(data.session.user);
      }
    });

    // Pantau perubahan autentikasi
    sb.auth.onAuthStateChange((event, session) => {
      if (session?.user) {
        dashboard(session.user);
      } else if (event === "SIGNED_OUT") {
        landing();
      }
    });
  }
})();
