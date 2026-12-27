(() => {
  const initBogoPopup = () => {
    const popup = document.getElementById('BogoUnlockedPopup');
    if (!popup || popup.dataset.enabled !== 'true') return;

    const isRepeatable = popup.dataset.repeatable === 'true';
    let prevEligibleQty = parseInt(popup.dataset.initialQty || '0', 10);
    if (Number.isNaN(prevEligibleQty)) prevEligibleQty = 0;

    const savingsEl = document.getElementById('BogoUnlockedPopup-Savings');
    const totalEl = document.getElementById('BogoUnlockedPopup-Total');
    const checkoutBtn = document.getElementById('BogoUnlockedPopup-Checkout');
    const dialogEl = popup.querySelector('.bogo-popup__dialog');
    let lastActiveElement = null;

    const closePopup = () => {
      if (popup.hidden) return;
      popup.classList.remove('is-open');
      popup.hidden = true;
      document.body.classList.remove('bogo-popup-open');
      if (lastActiveElement && typeof lastActiveElement.focus === 'function') {
        lastActiveElement.focus();
      }
    };

    const openPopup = (discountText, totalText) => {
      if (savingsEl) {
        savingsEl.textContent = discountText ? `-${discountText}` : '1 Item FREE';
      }
      if (totalEl) {
        totalEl.textContent = totalText || '';
        totalEl.closest('.bogo-popup__summary-row').hidden = !totalText;
      }

      const drawer = document.querySelector('cart-drawer');
      if (drawer && drawer.classList.contains('active') && typeof drawer.close === 'function') {
        drawer.close();
      }
      lastActiveElement = document.activeElement;
      popup.hidden = false;
      requestAnimationFrame(() => {
        popup.classList.add('is-open');
        dialogEl?.focus();
      });
      document.body.classList.add('bogo-popup-open');
    };

    const readStateFromDOM = () => {
      const stateEl =
        document.querySelector('cart-drawer [data-bogo-state]') ||
        document.querySelector('#main-cart-items [data-bogo-state]');

      if (!stateEl) {
        return { qty: 0, unlocked: false, discount: '', total: '' };
      }

      const qty = parseInt(stateEl.dataset.bogoEligibleQty || '0', 10);
      return {
        qty: Number.isNaN(qty) ? 0 : qty,
        unlocked: stateEl.dataset.bogoUnlocked === 'true',
        discount: stateEl.dataset.bogoDiscount || '',
        total: stateEl.dataset.bogoTotal || '',
      };
    };

    const evaluateStateChange = () => {
      const state = readStateFromDOM();
      const newQty = state.qty;

      let shouldTrigger = false;
      if (isRepeatable) {
        shouldTrigger =
          newQty >= 2 &&
          state.unlocked &&
          Math.floor(newQty / 2) > Math.floor(prevEligibleQty / 2);
      } else {
        shouldTrigger = prevEligibleQty < 2 && newQty >= 2;
      }

      prevEligibleQty = newQty;

      if (shouldTrigger) {
        openPopup(state.discount, state.total);
      }
    };

    popup.querySelectorAll('[data-bogo-popup-close]').forEach((el) => {
      el.addEventListener('click', closePopup);
    });

    document.addEventListener('keydown', (evt) => {
      if (evt.key === 'Escape' && !popup.hidden) {
        closePopup();
      }
    });

    if (checkoutBtn) {
      checkoutBtn.addEventListener('click', () => {
        closePopup();
        const drawerCheckoutBtn = document.getElementById('CartDrawer-Checkout');
        const pageCheckoutBtn = document.getElementById('checkout');
        if (drawerCheckoutBtn && !drawerCheckoutBtn.disabled) {
          drawerCheckoutBtn.click();
        } else if (pageCheckoutBtn && !pageCheckoutBtn.disabled) {
          pageCheckoutBtn.click();
        } else {
          window.location.href = window.routes?.cart_url || '/cart';
        }
      });
    }

    let evalTimer = null;
    const scheduleEvaluate = () => {
      clearTimeout(evalTimer);
      evalTimer = setTimeout(evaluateStateChange, 60);
    };

    const observeTarget = (el) => {
      if (!el) return;
      const observer = new MutationObserver(scheduleEvaluate);
      observer.observe(el, { childList: true, subtree: true });
    };

    observeTarget(document.querySelector('cart-drawer'));
    observeTarget(document.getElementById('main-cart-items'));

    if (typeof subscribe === 'function' && typeof PUB_SUB_EVENTS !== 'undefined' && PUB_SUB_EVENTS.cartUpdate) {
      subscribe(PUB_SUB_EVENTS.cartUpdate, () => {
        setTimeout(evaluateStateChange, 120);
      });
    }
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initBogoPopup);
  } else {
    initBogoPopup();
  }
})();
