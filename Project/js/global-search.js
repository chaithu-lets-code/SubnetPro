(function () {
  'use strict';

  function normalize(value) {
    return String(value || '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
  }

  function escapeHTML(value) {
    return String(value || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  document.addEventListener('DOMContentLoaded', () => {
    const input = document.getElementById('global-search-input');
    const results = document.getElementById('global-search-results');
    if (!input || !results) return;

    const items = Array.from(document.querySelectorAll('#sidebar .nav-btn, #sidebar .nav-sub'))
      .map(control => {
        const page = control.getAttribute('data-page');
        if (!page) return null;
        const label = control.textContent.replace(/\s+/g, ' ').trim();
        const section = control.closest('.nav-section');
        const sectionLabel = section ? section.querySelector('.nav-label')?.textContent.trim() || '' : '';
        return { page, label, sectionLabel, control };
      })
      .filter(Boolean)
      .filter((item, index, all) => all.findIndex(other => other.page === item.page && other.label === item.label) === index);

    let visibleItems = [];
    let activeIndex = -1;

    function closeResults() {
      results.hidden = true;
      input.setAttribute('aria-expanded', 'false');
      activeIndex = -1;
    }

    function openResults() {
      results.hidden = false;
      input.setAttribute('aria-expanded', 'true');
    }

    function selectResult(index) {
      const item = visibleItems[index];
      if (!item) return;
      closeResults();
      input.value = '';
      item.control.click();
      window.requestAnimationFrame(() => {
        const target = document.querySelector('.page.active');
        if (target) target.setAttribute('tabindex', '-1');
      });
    }

    function render() {
      const query = normalize(input.value);
      visibleItems = !query
        ? items.slice(0, 8)
        : items.map(item => {
            const haystack = normalize(`${item.label} ${item.sectionLabel} ${item.page}`);
            let score = 0;
            if (normalize(item.label) === query) score += 100;
            if (normalize(item.label).startsWith(query)) score += 40;
            if (haystack.includes(query)) score += 20;
            query.split(' ').forEach(word => {
              if (haystack.includes(word)) score += 8;
            });
            return { item, score };
          })
          .filter(entry => entry.score > 0)
          .sort((a, b) => b.score - a.score)
          .slice(0, 10)
          .map(entry => entry.item);

      activeIndex = visibleItems.length ? 0 : -1;

      if (!visibleItems.length) {
        results.innerHTML = '<div class="global-search-empty" role="option" aria-disabled="true">No matching tools</div>';
        openResults();
        return;
      }

      results.innerHTML = visibleItems.map((item, index) => `
        <button type="button" class="global-search-result${index === activeIndex ? ' active' : ''}" role="option" aria-selected="${index === activeIndex}" data-search-index="${index}" data-page="${escapeHTML(item.page)}">
          <span class="global-search-result-name">${escapeHTML(item.label)}</span>
          <span class="global-search-result-section">${escapeHTML(item.sectionLabel)}</span>
        </button>`).join('');
      openResults();
    }

    function updateActiveResult(nextIndex) {
      if (!visibleItems.length) return;
      activeIndex = (nextIndex + visibleItems.length) % visibleItems.length;
      results.querySelectorAll('.global-search-result').forEach((button, index) => {
        const active = index === activeIndex;
        button.classList.toggle('active', active);
        button.setAttribute('aria-selected', active ? 'true' : 'false');
      });
      results.querySelector('.global-search-result.active')?.scrollIntoView({ block: 'nearest' });
    }

    input.addEventListener('input', render);
    input.addEventListener('focus', render);

    input.addEventListener('keydown', event => {
      if (event.key === 'ArrowDown') {
        event.preventDefault();
        updateActiveResult(activeIndex + 1);
      } else if (event.key === 'ArrowUp') {
        event.preventDefault();
        updateActiveResult(activeIndex - 1);
      } else if (event.key === 'Enter') {
        event.preventDefault();
        selectResult(activeIndex);
      } else if (event.key === 'Escape') {
        event.preventDefault();
        input.value = '';
        closeResults();
      }
    });

    results.addEventListener('click', event => {
      const button = event.target.closest('[data-search-index]');
      if (!button) return;
      selectResult(Number(button.getAttribute('data-search-index')));
    });

    results.addEventListener('mousemove', event => {
      const button = event.target.closest('[data-search-index]');
      if (!button) return;
      updateActiveResult(Number(button.getAttribute('data-search-index')));
    });

    document.addEventListener('pointerdown', event => {
      if (!event.target.closest('.global-search')) closeResults();
    });

    document.addEventListener('keydown', event => {
      const openShortcut = (event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k';
      const slashShortcut = event.key === '/' && !['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName);
      if (openShortcut || slashShortcut) {
        event.preventDefault();
        input.focus();
        input.select();
        render();
      }
    });
  });
})();
