  </main>

  <footer class="site-footer">
    <div class="inner">
      <p>DeptLib, Computer Department Library. MCS3014 Teachers Assessment 2.</p>
      <p>Loans are for <?= (int) rules()['loan_days'] ?> days. Late fine is <?= e(money(rules()['fine_per_day'])) ?> a day.</p>
    </div>
  </footer>

  <div class="toast" id="toast" role="status" aria-live="polite" hidden></div>
  <script src="<?= e(url('assets/js/app.js')) ?>"></script>
</body>
</html>
