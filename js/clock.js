(function (app) {
    "use strict";
    var card = app.el("clock");
    var face = card && card.querySelector(".clock-face");
    var digital = app.el("digital");
    var analog = app.el("analog");
    var digits = app.el("digits");
    var cells = digits ? digits.getElementsByClassName("digit") : [];
    var secondsPair = app.el("seconds-pair");
    var period = app.el("period");
    var dateLabel = app.el("clock-date");
    var hourHand = app.el("hour-hand");
    var minuteHand = app.el("minute-hand");
    var secondHand = app.el("second-hand");
    var meta = dateLabel && dateLabel.parentNode;
    var sample = document.documentElement.style;
    var animated = [];
    var fallback, previousTick, activeFace, activeSize, label, dateToken, dateText;

    var missing = [];
    var analogMissing = [];
    var measuredSize = "Unavailable";
    function check(nodes, list) {
        Object.keys(nodes).forEach(function (name) { if (!nodes[name]) { list.push(name); } });
    }
    check({clock:card, "clock-face":face, digital:digital, digits:digits, "seconds-pair":secondsPair,
        period:period, "clock-date":dateLabel}, missing);
    var i;
    for (i = 0; i < 6; i += 1) {
        if (!cells[i] || !cells[i].firstElementChild) { missing.push("digit " + (i + 1)); }
    }
    check({analog:analog, "hour-hand":hourHand, "minute-hand":minuteHand, "second-hand":secondHand}, analogMissing);
    window.StandByDiagnostics.missing = missing.concat(analogMissing).join(", ") || "None";
    app.clockSize = function () { return measuredSize; };
    app.canFlip = ("webkitAnimation" in sample || "animation" in sample) &&
        ("webkitTransform" in sample || "transform" in sample) &&
        ("webkitPerspective" in sample || "perspective" in sample);
    if (app.canFlip && window.CSS && typeof window.CSS.supports === "function") {
        app.canFlip = window.CSS.supports("transform", "rotateX(90deg)") ||
            window.CSS.supports("-webkit-transform", "rotateX(90deg)");
    }
    function removeFlaps(cell) {
        while (cell.children.length > 1) { cell.removeChild(cell.lastChild); }
        cell.className = "digit";
    }
    app.cancelFlip = function () {
        window.clearTimeout(fallback);
        animated.forEach(removeFlaps);
        animated.length = 0;
        previousTick = null;
    };
    function complete(event) {
        var flap = event.target;
        var cell = flap.parentNode;
        if (!cell || (event.animationName !== "unfold" &&
            (event.animationName !== "fold" || cell.className !== "digit flip-lite"))) { return; }
        removeFlaps(cell);
        var index = animated.indexOf(cell);
        if (index !== -1) { animated.splice(index, 1); }
        if (!animated.length) { window.clearTimeout(fallback); }
    }
    function attachAnimation(root) {
        root.addEventListener("animationend", complete, false);
        root.addEventListener("webkitAnimationEnd", complete, false);
    }
    if (digits) { attachAnimation(digits); }
    function flap(cell, skin, value) {
        var layer = app.make("span", "", cell);
        layer.className = "flap " + skin;
        app.make("b", value, layer);
    }
    function change(cell, value, mode) {
        var base = cell.firstElementChild;
        var old = base.textContent;
        if (old === value) { return; }
        app.write(base, value);
        if (!app.canFlip || mode === "off" || !old || !value) { return; }
        if (cell.children.length > 1) {
            removeFlaps(cell);
            var index = animated.indexOf(cell);
            if (index !== -1) { animated.splice(index, 1); }
        }
        if (mode === "real") {
            flap(cell, "flap-bottom", old);
            flap(cell, "flap-bottom new", value);
        }
        flap(cell, "flap-top", old);
        cell.className = "digit flip-" + mode;
        animated.push(cell);
    }
    function armFallback() {
        if (!animated.length) { return; }
        window.clearTimeout(fallback);
        fallback = window.setTimeout(function () {
            animated.forEach(removeFlaps);
            animated.length = 0;
        }, 570);
    }
    app.previewFlip = function (host) {
        var cell = host.firstElementChild;
        if (!cell) {
            cell = app.make("span", "", host);
            cell.className = "digit";
            app.make("b", "8", cell);
            attachAnimation(host);
        }
        change(cell, cell.firstElementChild.textContent === "8" ? "9" : "8", app.settings.animation);
        armFallback();
    };
    function transform(hand, degrees) {
        var value = "rotate(" + degrees + "deg)";
        if (hand.style.webkitTransform !== value) { hand.style.webkitTransform = value; }
        if (hand.style.transform !== value) { hand.style.transform = value; }
    }
    app.clockFace = function (selected) {
        if (missing.length || (selected === "analog" && analogMissing.length)) { return false; }
        activeFace = selected;
        app.cancelFlip();
        card.setAttribute("data-face", selected);
        face.style.color = selected !== "night" && app.settings.clockcolor !== "default" ? app.settings.clockcolor : "";
        if (analog) { analog.hidden = selected !== "analog"; }
        digital.hidden = selected === "analog";
        var showSeconds = app.settings.seconds && selected !== "minimal";
        secondsPair.hidden = !showSeconds;
        if (secondHand) { secondHand.hidden = !showSeconds; }
        meta.hidden = selected === "minimal" || (!app.settings.showdate &&
            (app.settings.format === "24" || !app.settings.meridiem));
        activeSize = null;
        dateToken = null;
        return true;
    };
    app.fitClock = function () {
        if (missing.length) { return false; }
        var width = face.clientWidth;
        var height = face.clientHeight;
        measuredSize = width + " × " + height;
        if (width < 24 || height < 24) { return false; }
        var available = height - (meta.hidden ? 0 : 34);
        var factor = +app.settings.clocksize / 100;
        var token = width + ":" + height + ":" + factor;
        if (activeSize === token) { return true; }
        activeSize = token;
        var unit = card.getAttribute("data-face") === "flip" || card.getAttribute("data-face") === "static" ? .71 : .63;
        var columns = secondsPair.hidden ? 4 * unit + .31 : 6 * unit + .62;
        var size = Math.max(1, Math.floor(Math.min(width / columns, available / 1.13) * factor));
        var diameter = Math.max(1, Math.floor(Math.min(width, available) * factor));
        digits.style.fontSize = size + "px";
        if (analog) { analog.style.width = analog.style.height = diameter + "px"; }
        return true;
    };
    app.tickClock = function (now, animate, day) {
        var s = app.settings;
        var hour = now.getHours(), minute = now.getMinutes(), second = now.getSeconds();
        var h = s.format === "24" ? hour : hour % 12 || 12;
        var meridiem = activeFace !== "minimal" && s.format === "12" && s.meridiem ? (hour < 12 ? "AM" : "PM") : "";
        var text = app.pad(h) + app.pad(minute) + app.pad(second);
        var unit = secondsPair.hidden || activeFace === "analog" && secondHand.hidden ? 60000 : 1000;
        var tick = Math.floor(now.getTime() / unit);
        var mode = animate && activeFace === "flip" && tick - previousTick === 1 ? s.animation : "off";
        var displayHour = s.leading ? app.pad(h) : String(h);
        var full = displayHour + ":" + app.pad(minute) + (unit === 1000 ? ":" + app.pad(second) : "") + (meridiem ? " " + meridiem : "");
        var i, oldValue, newValue;
        var changed = [];
        var minuteChanged = animate && typeof previousTick === "number" &&
            Math.floor(previousTick * unit / 60000) === Math.floor(now.getTime() / 60000) - 1;
        previousTick = tick;
        if (activeFace === "analog") {
            transform(hourHand, hour % 12 * 30 + minute / 2);
            transform(minuteHand, minute * 6);
            if (!secondHand.hidden) { transform(secondHand, second * 6); }
        } else {
            for (i = 0; i < (secondsPair.hidden ? 4 : 6); i += 1) {
                oldValue = cells[i].firstElementChild.textContent;
                newValue = i === 0 && !s.leading && h < 10 ? "" : text.charAt(i);
                if (minuteChanged && i < 4 && oldValue !== newValue) {
                    changed.push({cell:cells[i], old:oldValue});
                }
                change(cells[i], newValue, mode);
            }
            if (mode !== "off") { armFallback(); }
        }
        if (minuteChanged && app.ghostMinute) {
            app.ghostMinute(now, changed, mode);
        }
        var visible = activeFace === "analog" ? analog : digital;
        label = (activeFace === "analog" ? "Analog clock, " : "") + full;
        if (visible.getAttribute("aria-label") !== label) { visible.setAttribute("aria-label", label); }
        if (dateToken !== day) {
            dateToken = day;
            dateText = (s.weekday ? app.weekdays[now.getDay()] + ", " : "") + app.months[now.getMonth()] + " " + now.getDate();
            app.write(dateLabel, s.showdate && activeFace !== "minimal" ? dateText : "");
        }
        app.write(period, meridiem);
        return unit;
    };
}(window.Dashboard));
