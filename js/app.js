/* Smart-Dev page behaviour: pricing selector, modals, filters, FAQ, form */
function initPage(scope) {
  var doc = scope.ownerDocument || scope;
  var win = doc.defaultView || window;
  function $(s, r) { return (r || scope).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || scope).querySelectorAll(s)); }
  var FORM_ENDPOINT = 'https://formspree.io/f/mgaapnqe';

  /* ---------- nav: shrink + active link + mobile menu ---------- */
  var nav = $('.nav');
  if (nav) {
    var onScroll = function () {
      var y = win.pageYOffset || doc.documentElement.scrollTop || 0;
      nav.classList.toggle('is-scrolled', y > 24);
    };
    onScroll();
    win.addEventListener('scroll', onScroll, { passive: true });

    var toggle = $('.menu-toggle', nav);
    if (toggle) {
      toggle.addEventListener('click', function () {
        var open = nav.classList.toggle('is-menu-open');
        toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
      });
      $$('.nav-links a', nav).forEach(function (a) {
        a.addEventListener('click', function () {
          nav.classList.remove('is-menu-open');
          toggle.setAttribute('aria-expanded', 'false');
        });
      });
      doc.addEventListener('keydown', function (e) {
        if (e.key === 'Escape' && nav.classList.contains('is-menu-open')) {
          nav.classList.remove('is-menu-open');
          toggle.setAttribute('aria-expanded', 'false');
          toggle.focus();
        }
      });
    }

    var navLinks = $$('.nav-links a', nav);
    var byId = {};
    navLinks.forEach(function (a) {
      var id = (a.getAttribute('href') || '').replace('#', '');
      if (id) byId[id] = a;
    });
    var watched = Object.keys(byId).map(function (id) { return doc.getElementById(id); }).filter(Boolean);
    if (watched.length && 'IntersectionObserver' in win) {
      var io = new win.IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          if (!en.isIntersecting) return;
          navLinks.forEach(function (a) { a.removeAttribute('aria-current'); });
          var link = byId[en.target.id];
          if (link) link.setAttribute('aria-current', 'true');
        });
      }, { rootMargin: '-45% 0px -50% 0px', threshold: 0 });
      watched.forEach(function (s) { io.observe(s); });
    }
  }

  /* ---------- pricing selector ---------- */
  var pricing = $('#pricing');
  if (pricing) {
    var tabs = $$('.tab', pricing);
    var panels = $$('.panel', pricing);
    var summary = $('[data-summary]', pricing);
    var hashLock = false;

    function panelOf(cat) {
      for (var i = 0; i < panels.length; i++) if (panels[i].getAttribute('data-cat') === cat) return panels[i];
      return null;
    }
    function levelOf(panel, level) {
      var list = $$('.level', panel);
      for (var i = 0; i < list.length; i++) if (list[i].getAttribute('data-level') === level) return list[i];
      return null;
    }
    function featList(panel, pkg) {
      var all = $$('[data-feats]', panel);
      for (var i = 0; i < all.length; i++) if (all[i].getAttribute('data-feats') === pkg) return all[i];
      return null;
    }
    function writeSummary(btn, catLabel) {
      if (!summary || !btn) return;
      var name = btn.getAttribute('data-name');
      var price = btn.getAttribute('data-price');
      var unit = btn.getAttribute('data-unit');
      var desc = btn.getAttribute('data-desc');
      var rec = btn.getAttribute('data-rec') === '1';
      var cat = btn.getAttribute('data-cat-label') || catLabel || '';
      var set = function (sel, txt) { var el = $(sel, summary); if (el) el.textContent = txt; };
      set('[data-sum-name]', name);
      set('[data-sum-desc]', desc);
      set('[data-sum-price]', price);
      set('[data-sum-unit]', unit);
      set('[data-sum-total]', price + ' ' + unit);
      var badge = $('[data-sum-badge]', summary);
      if (badge) badge.hidden = !rec;
      var ul = $('[data-sum-feats]', summary);
      var panel = btn.closest('.panel');
      var src = panel ? featList(panel, btn.getAttribute('data-pkg')) : null;
      if (ul && src) {
        ul.innerHTML = '';
        Array.prototype.slice.call(src.children).forEach(function (li) {
          var node = doc.createElement('li');
          node.innerHTML = '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg><span></span>';
          node.querySelector('span').textContent = li.textContent.trim();
          ul.appendChild(node);
        });
      }
      var order = $('[data-order]', summary);
      if (order) {
        order.setAttribute('data-pkg-name', name);
        order.setAttribute('data-pkg-price', price + ' ' + unit);
        order.setAttribute('data-pkg-cat', cat);
      }
    }
    function select(cat, level, updateHash) {
      var panel = panelOf(cat);
      if (!panel) return;
      tabs.forEach(function (t) {
        var on = t.getAttribute('data-cat') === cat;
        t.setAttribute('aria-selected', on ? 'true' : 'false');
        t.tabIndex = on ? 0 : -1;
      });
      panels.forEach(function (p) { p.hidden = p.getAttribute('data-cat') !== cat; });
      var btn = null;
      if (level === 'auto') {
        var recs = $$('.level', panel).filter(function (b) { return b.getAttribute('data-rec') === '1'; });
        btn = recs[0] || $$('.level', panel)[0];
      } else {
        btn = levelOf(panel, level) || $$('.level', panel)[0];
      }
      if (!btn) return;
      $$('.level', panel).forEach(function (b) {
        var on = b === btn;
        b.setAttribute('aria-checked', on ? 'true' : 'false');
        b.tabIndex = on ? 0 : -1;
      });
      var catLabel = '';
      var tab = tabs.filter(function (t) { return t.getAttribute('data-cat') === cat; })[0];
      if (tab) catLabel = tab.textContent.trim();
      $$('[data-feats]', panel).forEach(function (ul) {
        ul.hidden = ul.getAttribute('data-feats') !== btn.getAttribute('data-pkg');
      });
      var count = $('[data-feat-count]', panel);
      var src = featList(panel, btn.getAttribute('data-pkg'));
      if (count && src) count.textContent = src.children.length + ' مميزات';
      writeSummary(btn, catLabel);
      if (updateHash !== false) {
        try { win.history.replaceState(null, '', '#pricing/' + cat + '/' + btn.getAttribute('data-level')); } catch (err) {}
      }
    }
    function fromHash() {
      var m = (win.location.hash || '').match(/^#pricing\/([a-z-]+)\/([a-z-]+)/i);
      if (!m) return false;
      var panel = panelOf(m[1]);
      if (!panel) return false;
      select(m[1], m[2].toLowerCase(), false);
      return true;
    }

    tabs.forEach(function (tab, i) {
      tab.addEventListener('click', function () { select(tab.getAttribute('data-cat'), 'auto', true); });
      tab.addEventListener('keydown', function (e) {
        var dir = 0;
        if (e.key === 'ArrowLeft') dir = 1;
        else if (e.key === 'ArrowRight') dir = -1;
        if (!dir) return;
        e.preventDefault();
        var next = tabs[(i + dir + tabs.length) % tabs.length];
        next.focus();
        select(next.getAttribute('data-cat'), 'auto', true);
      });
    });
    $$('.level', pricing).forEach(function (btn) {
      btn.addEventListener('click', function () {
        var panel = btn.closest('.panel');
        select(panel.getAttribute('data-cat'), btn.getAttribute('data-level'), true);
      });
      btn.addEventListener('keydown', function (e) {
        if (e.key !== 'ArrowUp' && e.key !== 'ArrowDown') return;
        e.preventDefault();
        var panel = btn.closest('.panel');
        var list = $$('.level', panel);
        var i = list.indexOf(btn);
        var next = list[e.key === 'ArrowDown' ? Math.min(i + 1, list.length - 1) : Math.max(i - 1, 0)];
        if (next) { next.focus(); select(panel.getAttribute('data-cat'), next.getAttribute('data-level'), true); }
      });
    });
    $$('[data-goto-cat]', scope).forEach(function (link) {
      link.addEventListener('click', function (e) {
        e.preventDefault();
        select(link.getAttribute('data-goto-cat'), 'auto', true);
        var target = doc.getElementById('pricing');
        if (target) {
          try { target.scrollIntoView({ behavior: 'smooth', block: 'start' }); } catch (err) { target.scrollIntoView(); }
        }
      });
    });
    if (!fromHash()) select(tabs.length ? tabs[0].getAttribute('data-cat') : 'social', 'auto', false);
    win.addEventListener('hashchange', fromHash);

    /* ---------- modals ---------- */
    var openModal = null;
    var lastFocus = null;
    function openDialog(modal) {
      if (!modal) return;
      lastFocus = doc.activeElement;
      modal.classList.add('is-open');
      modal.removeAttribute('aria-hidden');
      openModal = modal;
      var focusable = $$('button, a[href], input, select, textarea', modal).filter(function (el) { return !el.disabled; });
      if (focusable.length) focusable[0].focus();
      doc.body.style.overflow = 'hidden';
    }
    function closeDialog(modal) {
      if (!modal) return;
      modal.classList.remove('is-open');
      modal.setAttribute('aria-hidden', 'true');
      openModal = null;
      doc.body.style.overflow = '';
      if (lastFocus && lastFocus.focus) lastFocus.focus();
    }
    $$('.modal', scope).forEach(function (modal) {
      $$('[data-close]', modal).forEach(function (b) { b.addEventListener('click', function () { closeDialog(modal); }); });
      modal.addEventListener('click', function (e) { if (e.target === modal || e.target.classList.contains('modal-backdrop')) closeDialog(modal); });
    });
    doc.addEventListener('keydown', function (e) {
      if (!openModal) return;
      if (e.key === 'Escape') { closeDialog(openModal); return; }
      if (e.key !== 'Tab') return;
      var focusable = $$('button, a[href], input, select, textarea', openModal).filter(function (el) { return !el.disabled; });
      if (!focusable.length) return;
      var first = focusable[0], last = focusable[focusable.length - 1];
      if (e.shiftKey && doc.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && doc.activeElement === last) { e.preventDefault(); first.focus(); }
    });

    var orderModal = $('#order-modal', scope);
    var orderBtn = summary ? $('[data-order]', summary) : null;
    if (orderBtn && orderModal) {
      orderBtn.addEventListener('click', function () {
        var name = orderBtn.getAttribute('data-pkg-name') || '';
        var price = orderBtn.getAttribute('data-pkg-price') || '';
        var cat = orderBtn.getAttribute('data-pkg-cat') || '';
        var t = function (sel, txt) { var el = $(sel, orderModal); if (el) el.textContent = txt; };
        t('[data-order-cat]', cat);
        t('[data-order-pkg]', name);
        t('[data-order-price]', price);
        var text = 'مرحباً سامي، عايز أطلب باقة ' + name + ' (' + price + ') من تصنيف ' + cat + '.';
        var wa = $('[data-order-wa]', orderModal);
        if (wa) wa.href = 'https://wa.me/201151915393?text=' + encodeURIComponent(text);
        var mail = $('[data-order-mail]', orderModal);
        if (mail) mail.href = 'mailto:smartydev.eg@gmail.com?subject=' + encodeURIComponent('طلب باقة ' + name) + '&body=' + encodeURIComponent(text);
        openDialog(orderModal);
      });
    }

    var projModal = $('#project-modal', scope);
    $$('[data-project]', scope).forEach(function (btn) {
      btn.addEventListener('click', function () {
        if (!projModal) return;
        var t = function (sel, txt) { var el = $(sel, projModal); if (el) el.textContent = txt; };
        t('[data-pj-title]', btn.getAttribute('data-title') || '');
        t('[data-pj-cat]', btn.getAttribute('data-cat') || '');
        t('[data-pj-desc]', btn.getAttribute('data-desc') || '');
        var link = btn.getAttribute('data-link') || '';
        var wrap = $('[data-pj-link-wrap]', projModal);
        var a = $('[data-pj-link]', projModal);
        if (a && link) { a.href = link; wrap.hidden = false; } else if (wrap) { wrap.hidden = true; }
        openDialog(projModal);
      });
    });
  }

  /* ---------- project filters ---------- */
  var chips = $$('.chip[data-filter]', scope);
  if (chips.length) {
    chips.forEach(function (chip) {
      chip.addEventListener('click', function () {
        var f = chip.getAttribute('data-filter');
        chips.forEach(function (c) { c.setAttribute('aria-pressed', c === chip ? 'true' : 'false'); });
        $$('.proj-card', scope).forEach(function (card) {
          var cats = (card.getAttribute('data-cats') || '').split('|');
          card.hidden = f !== 'all' && cats.indexOf(f) === -1;
        });
      });
    });
  }

  /* ---------- faq ---------- */
  var faqItems = $$('.faq-item', scope);
  faqItems.forEach(function (item) {
    var btn = $('.faq-q', item);
    if (!btn) return;
    btn.addEventListener('click', function () {
      var isOpen = item.classList.contains('is-open');
      faqItems.forEach(function (other) {
        other.classList.remove('is-open');
        var b = $('.faq-q', other);
        if (b) b.setAttribute('aria-expanded', 'false');
      });
      if (!isOpen) { item.classList.add('is-open'); btn.setAttribute('aria-expanded', 'true'); }
    });
  });

  /* ---------- contact form ---------- */
  var form = $('[data-form]', scope);
  if (form) {
    var status = $('[data-form-status]', form);
    var submitBtn = $('[data-form-submit]', form);
    function setErr(name, msg) {
      var el = $('[data-err="' + name + '"]', form);
      if (el) el.textContent = msg || '';
    }
    function val(name) {
      var el = form.querySelector('[name="' + name + '"]');
      return el ? String(el.value || '').trim() : '';
    }
    function doSubmit(e) {
      if (e) e.preventDefault();
      if (status) { status.textContent = ''; status.className = 'form-status'; }
      var name = val('name'), email = val('email'), phone = val('phone'), service = val('service'), msg = val('message');
      var ok = true;
      setErr('name', ''); setErr('email', ''); setErr('phone', ''); setErr('service', '');
      if (name.length < 2) { setErr('name', 'اكتب اسمك الكامل.'); ok = false; }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) { setErr('email', 'اكتب بريد إلكتروني صحيح.'); ok = false; }
      if (!/^01[0-9]{9}$/.test(phone.replace(/[\s-]/g, ''))) { setErr('phone', 'رقم مصري 11 رقم يبدأ بـ 01.'); ok = false; }
      if (!service) { setErr('service', 'اختار الخدمة المطلوبة.'); ok = false; }
      if (!ok) { if (status) { status.textContent = 'راجع الحقول المعلّمة.'; status.className = 'form-status is-err'; } return; }
      if (submitBtn) { submitBtn.disabled = true; submitBtn.textContent = 'جاري الإرسال…'; }
      var payload = { name: name, email: email, phone: phone, service: service, message: msg };
      var done = function (success) {
        if (submitBtn) { submitBtn.disabled = false; submitBtn.textContent = 'إرسال الطلب'; }
        if (!status) return;
        if (success) {
          status.textContent = 'تم إرسال طلبك. هتوصلنا الرسالة وهنرد عليك في أقرب وقت.';
          status.className = 'form-status is-ok';
          form.reset();
        } else {
          status.innerHTML = '';
          status.className = 'form-status is-err';
          status.appendChild(doc.createTextNode('تعذر إرسال النموذج من هنا. '));
          var a = doc.createElement('a');
          a.href = 'https://wa.me/201151915393?text=' + encodeURIComponent('مرحباً سامي، عايز أستفسر عن ' + (service || 'خدماتكم'));
          a.textContent = 'ابعت الطلب على واتساب';
          a.style.color = 'inherit';
          a.style.textDecoration = 'underline';
          status.appendChild(a);
        }
      };
      try {
        fetch(FORM_ENDPOINT, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
          body: JSON.stringify(payload)
        }).then(function (r) { done(r.ok); }).catch(function () { done(false); });
      } catch (err) { done(false); }
    }
    form.addEventListener('submit', doSubmit);
    if (submitBtn) {
      submitBtn.addEventListener('click', function (e) {
        e.preventDefault();
        doSubmit();
      });
    }
  }
}

initPage(document);
