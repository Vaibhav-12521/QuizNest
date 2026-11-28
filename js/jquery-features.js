/* =========================================================
   jquery-features.js – all jQuery usage lives in this file
   Feature 1: FAQ accordion          – selectors, click event, slideToggle() effect
   Feature 2: Question crossfade     – fadeTo() effect
   Feature 3: Option highlighting    – DOM traversal: closest(), siblings(), find()
   Feature 4: Answer review toggle   – slideToggle() + attribute changes
   Feature 5: Toast notification     – fadeIn() / delay() / fadeOut()
   Durations stay at or under 200ms so the UI feels responsive.
   ========================================================= */

window.QNjq = (function ($) {
  'use strict';

  /* Feature 1 – FAQ accordion on the home page */
  function initAccordion() {
    $('.faq-q').on('click', function () {
      const $btn = $(this);
      const expanded = $btn.attr('aria-expanded') === 'true';
      // DOM traversal: from the button go up to the item, then find its answer
      $btn.closest('.faq-item').find('.faq-a').stop(true, true).slideToggle(200);
      $btn.attr('aria-expanded', String(!expanded));
    });
  }

  /* Feature 2 – crossfade between questions.
     Mouse/touch: quick 120ms fade out + 150ms fade in with a light blur.
     Keyboard: no animation at all (keyboard actions repeat often). */
  function swapQuestion(card, renderFn, animate) {
    const $card = $(card);
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!animate || reduceMotion) {
      renderFn();
      return;
    }
    $card.stop(true, true).addClass('is-swapping').fadeTo(120, 0, function () {
      renderFn();
      $card.fadeTo(150, 1, function () { $card.removeClass('is-swapping'); });
    });
  }

  /* Feature 3 – highlight the chosen option and un-highlight its siblings */
  function highlightOption(button) {
    const $btn = $(button);
    $btn.addClass('is-selected').attr('aria-checked', 'true')
      .siblings('.option').removeClass('is-selected').attr('aria-checked', 'false');
    // Traverse up to the question card and update its "answered" status text
    $btn.closest('.question-card').find('.answer-status').text('Answer saved');
  }

  /* Feature 4 – show / hide the answer review on the result page */
  function initReviewToggle() {
    $('#reviewToggle').on('click', function () {
      const $btn = $(this);
      const open = $btn.attr('aria-expanded') === 'true';
      $('#reviewList').stop(true, true).slideToggle(200);
      $btn.attr('aria-expanded', String(!open)).text(open ? 'Show answer review' : 'Hide answer review');
    });
  }

  /* Feature 5 – toast message */
  function flashToast(toast) {
    $(toast).stop(true, true).fadeIn(150).delay(1800).fadeOut(150);
  }

  $(function () {
    initAccordion();
    initReviewToggle();
  });

  return { swapQuestion, highlightOption, flashToast };
})(jQuery);
