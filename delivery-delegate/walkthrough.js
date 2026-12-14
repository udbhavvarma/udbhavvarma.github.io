(function () {
    var root = document.getElementById('walkthrough');
    if (!root) return;
    var cols = root.querySelectorAll('ol');
    var next = document.getElementById('walk-next');
    var reset = document.getElementById('walk-reset');
    var status = document.getElementById('walk-status');
    var live = document.getElementById('walk-live');
    var caption = root.querySelector('.walk-caption');
    var total = cols[0].children.length;
    var step = 1;

    function render(announce) {
        cols.forEach(function (ol) {
            Array.prototype.forEach.call(ol.children, function (li, i) {
                li.hidden = i >= step;
                li.classList.toggle('is-new', announce && i === step - 1);
            });
        });
        caption.hidden = step < total;
        status.textContent = 'Step ' + step + ' of ' + total;
        next.disabled = step >= total;
        reset.disabled = step === 1;
        next.textContent = step === total ? 'Complete' : 'Next step';
        if (announce && step > 0) {
            var today = cols[0].children[step - 1].textContent;
            var fresh = cols[1].children[step - 1].textContent;
            live.textContent = 'Step ' + step + '. Today: ' + today + ' With a nominated collector: ' + fresh +
                (step === total ? ' ' + caption.textContent : '');
        } else {
            live.textContent = '';
        }
    }

    next.addEventListener('click', function () {
        if (step < total) step++;
        render(true);
        if (step >= total) reset.focus();
    });
    reset.addEventListener('click', function () {
        step = 1;
        render(false);
        next.focus();
    });
    render(false);
})();
