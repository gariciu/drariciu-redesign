/* Dr. Gabe Ariciu, DC — site.js
   Vanilla, dependency-free. (1) scroll-reveal, (2) sticky-header state,
   (3) mobile nav toggle. Kept tiny; no external requests. */
(function () {
  "use strict";
  var doc = document;

  /* 1. Scroll reveal via IntersectionObserver */
  var reveals = doc.querySelectorAll(".reveal");
  if ("IntersectionObserver" in window && reveals.length) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) {
          e.target.classList.add("in-view");
          io.unobserve(e.target);
        }
      });
    }, { rootMargin: "0px 0px -10% 0px", threshold: 0 });
    // threshold stays 0: a percentage threshold can never be met by an element
    // taller than the viewport, which left long articles invisible on phones.
    reveals.forEach(function (el) { io.observe(el); });
  } else {
    reveals.forEach(function (el) { el.classList.add("in-view"); });
  }

  /* 1b. A link to an FAQ question (e.g. /faq/#membership) opens that answer */
  var openLinkedDetails = function () {
    var id = location.hash.slice(1);
    var el = id && doc.getElementById(id);
    if (el && el.tagName === "DETAILS") { el.open = true; el.scrollIntoView(); }
  };
  openLinkedDetails();
  window.addEventListener("hashchange", openLinkedDetails);

  /* 2. Sticky-header scrolled state */
  var header = doc.querySelector(".site-header");
  if (header) {
    var onScroll = function () {
      header.classList.toggle("is-scrolled", window.scrollY > 12);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
  }

  /* 3. Mobile nav toggle */
  var toggle = doc.querySelector(".nav-toggle");
  var nav = doc.querySelector(".nav");
  var backdrop = doc.querySelector(".nav-backdrop");
  if (toggle && nav) {
    var setOpen = function (open) {
      nav.classList.toggle("is-open", open);
      if (backdrop) backdrop.classList.toggle("is-open", open);
      toggle.setAttribute("aria-expanded", open ? "true" : "false");
      doc.body.style.overflow = open ? "hidden" : "";
    };
    toggle.addEventListener("click", function () {
      setOpen(toggle.getAttribute("aria-expanded") !== "true");
    });
    if (backdrop) backdrop.addEventListener("click", function () { setOpen(false); });
    nav.addEventListener("click", function (e) {
      if (e.target.closest("a")) setOpen(false);
    });
    doc.addEventListener("keydown", function (e) {
      if (e.key === "Escape") setOpen(false);
    });
  }

  /* 4. Formspree AJAX submit for any .ajax-form, falls back to normal POST */
  var ajaxForms = doc.querySelectorAll(".ajax-form");
  ajaxForms.forEach(function (form) {
    var status = form.querySelector(".form-status");
    var successMsg = form.getAttribute("data-success-message")
      || "Thanks — your message has been sent. I'll get back to you soon.";
    var redirectTo = form.getAttribute("data-redirect");
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var recaptchaBox = form.querySelector(".g-recaptcha");
      if (recaptchaBox && (typeof grecaptcha === "undefined" || !grecaptcha.getResponse())) {
        if (status) {
          status.textContent = "Please check the “I'm not a robot” box before sending.";
          status.className = "form-status form-status--err";
        }
        return;
      }
      var btn = form.querySelector("button[type=submit]");
      btn.disabled = true;
      if (status) { status.textContent = "Sending…"; status.className = "form-status"; }
      fetch(form.action, {
        method: "POST",
        body: new FormData(form),
        headers: { "Accept": "application/json" }
      }).then(function (res) {
        if (res.ok) {
          form.reset();
          if (status) {
            status.textContent = successMsg;
            status.className = "form-status form-status--ok";
          }
          if (redirectTo) {
            setTimeout(function () { window.location.href = redirectTo; }, 900);
          }
        } else {
          return res.json().then(function (data) {
            var msg = (data && data.errors && data.errors.map(function (x) { return x.message; }).join(", "))
              || "Something went wrong. Please try emailing doc@drariciu.com directly.";
            if (status) { status.textContent = msg; status.className = "form-status form-status--err"; }
          });
        }
      }).catch(function () {
        if (status) {
          status.textContent = "Something went wrong. Please try emailing doc@drariciu.com directly.";
          status.className = "form-status form-status--err";
        }
      }).finally(function () {
        btn.disabled = false;
      });
    });
  });

  /* 5. Order Labs: running total + add-on search filter */
  var labsForm = doc.getElementById("labs-form");
  if (labsForm) {
    var totalEl = doc.getElementById("lab-total-amount");
    var totalHidden = doc.getElementById("lab-total-hidden");
    var addonsBox = doc.getElementById("lab-total-addons");
    var PANEL_PRICE = 210.58;
    var recalcTotal = function () {
      var addonsTotal = 0;
      var rowsHtml = "";
      labsForm.querySelectorAll("input[type=checkbox][data-price]:checked").forEach(function (cb) {
        var price = parseFloat(cb.getAttribute("data-price")) || 0;
        addonsTotal += price;
        var rowEl = cb.closest(".lab-row--pick");
        var nameEl = rowEl ? rowEl.querySelector(".lab-row__name") : null;
        var name = nameEl ? nameEl.textContent : "Add-on";
        rowsHtml += '<div class="lab-total__row"><span>' + name + "</span><span>$" + price.toFixed(2) + "</span></div>";
      });
      if (addonsBox) {
        if (addonsTotal > 0) {
          rowsHtml += '<div class="lab-total__row lab-total__row--subtotal"><span>Add-ons Subtotal</span><span>$' + addonsTotal.toFixed(2) + "</span></div>";
          addonsBox.innerHTML = rowsHtml;
          addonsBox.hidden = false;
        } else {
          addonsBox.innerHTML = "";
          addonsBox.hidden = true;
        }
      }
      var total = PANEL_PRICE + addonsTotal;
      var formatted = "$" + total.toFixed(2);
      if (totalEl) totalEl.textContent = formatted;
      if (totalHidden) totalHidden.value = formatted;
    };
    labsForm.addEventListener("change", function (e) {
      if (e.target.matches("input[type=checkbox]")) recalcTotal();
    });
    recalcTotal();

    /* Category tab slider */
    var tabs = labsForm.querySelectorAll(".lab-tab");
    var tabpanels = labsForm.querySelectorAll(".lab-tabpanel");
    var tabpanelsWrap = labsForm.querySelector(".lab-tabpanels");
    tabs.forEach(function (tab) {
      tab.addEventListener("click", function () {
        if (tabpanelsWrap && tabpanelsWrap.classList.contains("is-searching")) return;
        tabs.forEach(function (t) {
          t.classList.remove("is-active");
          t.setAttribute("aria-selected", "false");
        });
        tab.classList.add("is-active");
        tab.setAttribute("aria-selected", "true");
        var target = tab.getAttribute("data-panel");
        tabpanels.forEach(function (panel) {
          panel.classList.toggle("is-active", panel.getAttribute("data-panel") === target);
        });
      });
    });

    var labSearch = doc.getElementById("lab-search");
    if (labSearch) {
      labSearch.addEventListener("keydown", function (e) {
        if (e.key === "Enter") e.preventDefault();
      });
      labSearch.addEventListener("input", function () {
        var q = labSearch.value.trim().toLowerCase();
        if (tabpanelsWrap) tabpanelsWrap.classList.toggle("is-searching", !!q);
        tabpanels.forEach(function (panel) {
          var anyVisible = false;
          panel.querySelectorAll(".lab-row--pick").forEach(function (row) {
            var nameEl = row.querySelector(".lab-row__name");
            var name = nameEl ? nameEl.textContent.toLowerCase() : "";
            var match = !q || name.indexOf(q) !== -1;
            row.style.display = match ? "" : "none";
            if (match) anyVisible = true;
          });
          if (q) {
            panel.classList.toggle("is-searching-visible", anyVisible);
          } else {
            panel.classList.remove("is-searching-visible");
          }
        });
      });
    }
  }

  /* 6. Google Ads conversion tracking for Jane App click-throughs */
  doc.addEventListener("click", function (e) {
    var link = e.target.closest('a[href*="janeapp.com"]');
    if (!link || typeof gtag !== "function") return;

    // Let the browser handle ctrl/cmd/shift/middle-click (opening a new tab/window)
    // natively -- just track it without hijacking navigation.
    if (e.button === 1 || e.metaKey || e.ctrlKey || e.shiftKey) {
      gtag("event", "conversion", { send_to: "AW-10897801558/XkcpCP-g-LEbENaCvcwo" });
      return;
    }

    var href = link.href;
    var openInNewTab = link.target === "_blank";
    var navigated = false;
    var goToJane = function () {
      if (navigated) return;
      navigated = true;
      if (openInNewTab) {
        window.open(href, "_blank", "noopener");
      } else {
        window.location.href = href;
      }
    };
    e.preventDefault();
    gtag("event", "conversion", {
      send_to: "AW-10897801558/XkcpCP-g-LEbENaCvcwo",
      event_callback: goToJane
    });
    setTimeout(goToJane, 1000);
  });
})();
