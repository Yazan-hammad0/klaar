(function(){
  function tablist(sel, onPick){
    var tabs = [].slice.call(document.querySelectorAll(sel + ' [role="tab"]'));
    function pick(t, focus){
      tabs.forEach(function(x){ var on = x === t; x.setAttribute('aria-selected', on); x.tabIndex = on ? 0 : -1; document.getElementById(x.getAttribute('aria-controls')).hidden = !on; });
      if (focus) t.focus();
      if (onPick) onPick(t);
    }
    tabs.forEach(function(t, i){
      t.addEventListener('click', function(){ pick(t); });
      t.addEventListener('keydown', function(e){
        var d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
        if (d){ e.preventDefault(); pick(tabs[(i + d + tabs.length) % tabs.length], true); }
      });
    });
    return pick;
  }
  tablist('.tabs');
  var opts = [].slice.call(document.querySelectorAll('#opts button'));
  opts.forEach(function(b){
    b.addEventListener('click', function(){
      var ok = b.getAttribute('data-ok') === '1';
      opts.forEach(function(x){ x.disabled = true; if (x.getAttribute('data-ok') === '1') x.classList.add('right'); });
      if (!ok) b.classList.add('wrong');
      document.getElementById('verdict').textContent = ok ? 'Right.' : 'Not quite. The entering car goes first.';
      document.getElementById('why').hidden = false;
    });
  });
})();
