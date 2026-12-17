// Synchronized playback for the per-method result videos.
//
// Every .result-group holds clips of one sample (one per method) that share the
// same length. The clips in a group are started together, restarted together
// once all of them have ended, and paused while the group is off screen.
// Groups whose TCM clip is marked [data-audio-source] get a sound toggle; only
// one group plays sound at a time.
(function () {
  'use strict';

  var groups = [];

  function makeButton(label) {
    var b = document.createElement('button');
    b.type = 'button';
    b.className = 'button is-small is-rounded';
    b.textContent = label;
    return b;
  }

  function setupGroup(el) {
    var videos = Array.prototype.slice.call(el.querySelectorAll('video'));
    if (!videos.length) return;

    var audioSource = el.querySelector('video[data-audio-source]');
    var ended = 0;
    var visible = false;
    var soundButton = null;

    function play(v) {
      var p = v.play();
      if (p && p.catch) p.catch(function () {});
    }

    function restart() {
      ended = 0;
      videos.forEach(function (v) {
        v.pause();
        v.currentTime = 0;
      });
      videos.forEach(play);
    }

    function pause() {
      videos.forEach(function (v) { v.pause(); });
    }

    function setSound(on) {
      if (!audioSource) return;
      audioSource.muted = !on;
      soundButton.textContent = on ? 'Sound: on' : 'Sound: off';
      soundButton.classList.toggle('is-info', on);
    }

    videos.forEach(function (v) {
      v.loop = false;
      v.muted = true;
      v.addEventListener('ended', function () {
        ended += 1;
        if (ended >= videos.length && visible) restart();
      });
    });

    var toolbar = el.querySelector('.result-toolbar');
    if (toolbar) {
      var replay = makeButton('Replay');
      replay.addEventListener('click', restart);
      toolbar.appendChild(replay);

      if (audioSource) {
        soundButton = makeButton('Sound: off');
        soundButton.addEventListener('click', function () {
          var turnOn = audioSource.muted;
          groups.forEach(function (g) { g.setSound(false); });
          if (turnOn) {
            setSound(true);
            restart();
          }
        });
        toolbar.appendChild(soundButton);
      }
    }

    var group = {
      el: el,
      setSound: setSound,
      show: function () { visible = true; restart(); },
      hide: function () { visible = false; pause(); }
    };
    groups.push(group);
    return group;
  }

  function init() {
    var els = document.querySelectorAll('.result-group');
    Array.prototype.forEach.call(els, setupGroup);

    if (!('IntersectionObserver' in window)) {
      groups.forEach(function (g) { g.show(); });
      return;
    }

    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        var g = groups.filter(function (x) { return x.el === entry.target; })[0];
        if (!g) return;
        if (entry.isIntersecting) g.show(); else g.hide();
      });
    }, { threshold: 0.25 });

    groups.forEach(function (g) { observer.observe(g.el); });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
