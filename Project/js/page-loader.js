// SubnetLab Pro — lazy page loader and navigation history
(function () {
  'use strict';

  const $ = id => document.getElementById(id);

  const PAGE_SCRIPTS = {
    'acl-builder': ['Project/js/acl.js'],
    'acl-sim': ['Project/js/acl.js'],
    'arp': ['Project/js/arp.js'],
    'bgp-anim': ['Project/js/bgp-anim.js'],
    'bgp-asn': ['Project/js/bgp-asn.js'],
    'bgp-communities': ['Project/js/bgp-communities.js'],
    'bgp-hijack': ['Project/js/bgp.js'],
    'bgp-nexthop': ['Project/js/bgp-nexthop.js'],
    'bgp-regex': ['Project/js/bgp-regex.js'],
    'bgp-tool': ['Project/js/bgp.js'],
    'ccie': ['Project/js/course.js'],
    'ccna': ['Project/js/course.js'],
    'ccnp': ['Project/js/course.js'],
    'converters': ['Project/js/converters.js'],
    'dhcp': ['Project/js/dhcp.js'],
    'dhcp-relay': ['Project/js/dhcp-relay.js'],
    'dns': ['Project/js/dns.js'],
    'eigrp': ['Project/js/eigrp.js'],
    'icmp': ['Project/js/icmp.js'],
    'interview': ['Project/js/interview.js'],
    'mac': ['Project/js/mac.js'],
    'mtu': ['Project/js/mtu.js'],
    'nat': ['Project/js/nat.js'],
    'ospf-atc': ['Project/js/ospf.js'],
    'ospf-dr': ['Project/js/ospf-2.js'],
    'ospf-lsa': ['Project/js/ospf-2.js'],
    'ospf-psel': ['Project/js/ospf.js'],
    'ospf-sim': ['Project/js/ospf-2.js'],
    'ospf-fc': ['Project/js/ospf-phase89.js'],
    'ospf-summ': ['Project/js/ospf-phase89.js'],
    'ospf-lt': ['Project/js/ospf-phase101213.js'],
    'ospf-rf': ['Project/js/ospf-phase101213.js'],
    'ospf-sa': ['Project/js/ospf-phase101213.js'],
    'password': ['Project/js/password.js'],
    'ping': ['Project/js/ping.js'],
    'ports': ['Project/js/ports.js'],
    'qos': ['Project/js/qos.js'],
    'route-summary': ['Project/js/route-summary.js'],
    'tcp-seg': ['Project/js/tcp-segment.js'],
    'tls': ['Project/js/tls.js'],
    'vpn': ['Project/js/vpn.js'],
    'topology-builder': ['Project/js/topology-builder.js']
  };

  const loadedScripts = new Map();

  function loadScript(src) {
    if (loadedScripts.has(src)) return loadedScripts.get(src);
    const promise = new Promise((resolve, reject) => {
      const existing = Array.from(document.scripts).find(script => script.src.endsWith(src));
      if (existing) {
        existing.dataset.loaded === 'true' ? resolve() : existing.addEventListener('load', () => resolve(), { once: true });
        existing.addEventListener('error', () => reject(new Error('Failed to load ' + src)), { once: true });
        return;
      }

      const script = document.createElement('script');
      script.src = src;
      script.async = false;
      script.onload = () => {
        script.dataset.loaded = 'true';
        resolve();
      };
      script.onerror = () => reject(new Error('Failed to load ' + src));
      document.head.appendChild(script);
    });
    loadedScripts.set(src, promise);
    return promise;
  }

  function loadPageScripts(id) {
    const list = PAGE_SCRIPTS[id];
    if (!list || !list.length) return Promise.resolve();
    return Promise.all(list.map(loadScript));
  }

  const pageCleanups = new Map();
  window.registerPageCleanup = function (id, cleanup) {
    if (typeof cleanup === 'function') pageCleanups.set(id, cleanup);
  };

  function stopPageAnimations(id) {
    const cleanup = pageCleanups.get(id);
    if (typeof cleanup === 'function') cleanup();
  }

  function announcePage(id, pageElement) {
    const title = pageElement && pageElement.querySelector('.page-title');
    const live = document.getElementById('page-status');
    if (live) {
      live.textContent = '';
      window.setTimeout(() => {
        live.textContent = 'Opened ' + (title ? title.textContent.trim() : id);
      }, 30);
    }
  }

  window.gotoPage = function (id, btn, updateHistory = true) {
    const previous = document.querySelector('.page.active');
    const previousId = previous ? previous.id.replace(/^page-/, '') : '';
    if (previousId && previousId !== id) stopPageAnimations(previousId);

    const page = $( 'page-' + id );
    if (!page) return;

    document.querySelectorAll('.page').forEach(item => item.classList.remove('active'));
    document.querySelectorAll('.nav-btn').forEach(item => {
      item.classList.remove('active');
      item.removeAttribute('aria-current');
    });

    page.classList.add('active');
    void page.offsetWidth;
    page.classList.add('fade-up');

    if (btn) {
      btn.classList.add('active');
      btn.setAttribute('aria-current', 'page');
    }

    if (typeof syncSidebarActiveSection === 'function') syncSidebarActiveSection();
    if (window.innerWidth <= 700 && typeof closeMob === 'function') closeMob();

    announcePage(id, page);
    loadPageScripts(id).then(() => {
      if (typeof runPageInit === 'function') runPageInit(id);
      if (id === 'topology-builder') {
        window.setTimeout(() => {
          if (typeof window.topologyBuilderInit === 'function') window.topologyBuilderInit();
        }, 50);
        window.setTimeout(() => {
          const topologyPage = document.getElementById('page-topology-builder');
          if (topologyPage && topologyPage.querySelector('.tb-loading') && typeof window.topologyBuilderInit === 'function') {
            window.topologyBuilderInit();
          }
        }, 500);
      }
    }).catch(error => console.error(error));

    try {
      if (updateHistory && history && history.pushState && location.hash !== '#' + id) {
        history.pushState({ page: id }, '', '#' + id);
      }
    } catch (_) {}
  };

  window.loadPageScripts = loadPageScripts;
  window.loadScript = loadScript;

  window.addEventListener('popstate', () => {
    const hash = (location.hash || '#calc').slice(1);
    const id = /^[a-z0-9-]+$/i.test(hash) ? hash : 'calc';
    const button = document.querySelector('.nav-btn[data-page="' + id + '"]');
    window.gotoPage(id, button, false);
  });
})();
