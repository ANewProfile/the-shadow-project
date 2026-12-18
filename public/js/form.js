(function () {
  document.documentElement.classList.add('js');

  // Show the custom text box only when "Something of my own" is chosen.
  function syncCustom(sel) {
    var box = document.querySelector('[data-custom-for="' + sel.id.replace('f-', '') + '"]');
    if (box) box.hidden = sel.value !== 'custom';
  }
  var field = document.getElementById('f-field');
  var greet = document.getElementById('f-greetingChoice');
  var greetCustom = document.getElementById('f-greetingCustom');
  var greetNote = document.getElementById('greeting-preview');

  function updateGreeting() {
    if (!greet || !greetNote) return;
    if (greet.value === 'students') greetNote.textContent = 'Your letter will begin: \u201CDear students,\u201D';
    else if (greet.value === 'future') {
      var opt = field && field.selectedOptions[0];
      var who = opt && opt.dataset.future ? opt.dataset.future : '[your field]';
      greetNote.textContent = 'Your letter will begin: \u201CDear future ' + who + ',\u201D';
    } else greetNote.textContent = '';
  }

  ['f-greetingChoice', 'f-signoffChoice'].forEach(function (id) {
    var sel = document.getElementById(id);
    if (!sel) return;
    syncCustom(sel);
    sel.addEventListener('change', function () { syncCustom(sel); updateGreeting(); });
  });
  if (field) field.addEventListener('change', updateGreeting);
  updateGreeting();

  // Soft character guide (never blocks typing).
  document.querySelectorAll('textarea[data-guide]').forEach(function (ta) {
    var out = document.querySelector('[data-counter-for="' + ta.id + '"]');
    var guide = Number(ta.dataset.guide), max = Number(ta.dataset.max);
    function update() {
      var n = ta.value.length;
      var msg = n + ' characters';
      if (n > max) msg += ' \u2014 a bit over the limit of ' + max + '; please trim';
      else if (n > guide) msg += ' \u2014 a nice long paragraph! (limit ' + max + ')';
      else msg += ' \u2014 about ' + guide + ' is a comfortable length';
      out.textContent = msg;
      out.classList.toggle('over', n > max);
    }
    ta.addEventListener('input', update);
    update();
  });

  var summary = document.getElementById('error-summary');
  if (summary) summary.focus();
})();
