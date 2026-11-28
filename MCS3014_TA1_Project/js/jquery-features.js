window.QNjq = (function ($) {
  'use strict';

  function initAccordion() {
    $('.faq-q').on('click', function () {
      const $btn = $(this);
      const expanded = $btn.attr('aria-expanded') === 'true';
      $btn.closest('.faq-item').find('.faq-a').stop(true, true).slideToggle(200);
      $btn.attr('aria-expanded', String(!expanded));
    });
  }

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

  function highlightOption(button) {
    const $btn = $(button);
    $btn.addClass('is-selected').attr('aria-checked', 'true')
      .siblings('.option').removeClass('is-selected').attr('aria-checked', 'false');
    $btn.closest('.question-card').find('.answer-status').text('Answer saved');
  }

  function initReviewToggle() {
    $('#reviewToggle').on('click', function () {
      const $btn = $(this);
      const open = $btn.attr('aria-expanded') === 'true';
      $('#reviewList').stop(true, true).slideToggle(200);
      $btn.attr('aria-expanded', String(!open)).text(open ? 'Show answer review' : 'Hide answer review');
    });
  }

  function flashToast(toast) {
    $(toast).stop(true, true).fadeIn(150).delay(1800).fadeOut(150);
  }

  $(function () {
    initAccordion();
    initReviewToggle();
  });

  return { swapQuestion, highlightOption, flashToast };
})(jQuery);
