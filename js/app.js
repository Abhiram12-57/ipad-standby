(function (app) {
    "use strict";
    var shell = app.el("app");
    var workspace = app.el("workspace");
    var clock = app.el("clock");
    var calendar = app.el("calendar");
    var weather = app.el("weather");
    var settings = app.el("settings");
    var supports = app.el("supports");
    var nav = app.el("navigation");
    var navButtons = nav.getElementsByTagName("button");
    var diagnostic = window.StandByDiagnostics;
    var clockError = app.el("clock-error");
    var currentFace;
    var controls = app.el("standby-controls");
    var touch = app.el("clock-touch");
    var reminder = app.el("reminder-banner");
    var notice = app.el("reminder-text");
    var faceName = app.el("face-name");
    var smartEvent = app.el("smart-event");
    var smartWeather = app.el("smart-weather");
    var hideKey = "hidden" in document ? "hidden" : "webkitHidden";
    var view = "home", smart = false, weatherVisible = false;
    var wake, fitTimer, lastWidth, lastHeight, lastClock = null;
    var controlsUntil = 0, swipeX, swipeY, lastSwipe = 0;
    app.weekdays = ["Sunday","Monday","Tuesday","Wednesday","Thursday","Friday","Saturday"];
    app.view = function () { return view; };

    function showControls(visible) {
        controls.hidden = !visible;
        controlsUntil = visible ? Date.now() + 8000 : 0;
        if (!visible && view === "clock" && touch && controls.contains(document.activeElement)) { touch.focus(); }
    }
    function weatherNeeded() {
        return weatherVisible || app.settings.ghostPet && view === "clock";
    }
    function applyWeather() {
        var visible = !document[hideKey];
        app.weatherDisplay(visible && weatherNeeded(), visible && !weather.hidden, visible && view === "weather");
    }
    function present(fullFace) {
        var home = view === "home", immersive = view === "clock";
        currentFace = fullFace;
        smart = immersive && fullFace === "smart";
        workspace.className = "workspace " + (immersive ? "immersive" + (smart ? " smart" : "") : home ? "home" : "expanded");
        if (clock) { clock.hidden = !home && !immersive; }
        calendar.hidden = !((home && app.settings["widget-calendar"]) || view === "calendar" || smart);
        weather.hidden = !((home && app.settings["widget-weather"]) || view === "weather");
        supports.hidden = calendar.hidden && weather.hidden;
        settings.hidden = view !== "settings";
        nav.hidden = immersive;
        if (touch) { touch.setAttribute("aria-label", immersive ? "Show clock controls" : "Open fullscreen clock"); }
        app.ghostSync();
        app.write(faceName, app.faces[fullFace]);
        weatherVisible = !weather.hidden || smart && app.settings.smartWeather;
    }
    function clockUnit() { return app.settings.seconds && currentFace !== "minimal" ? 1000 : 60000; }
    function renderClock(face) {
        var now = new Date();
        if (!app.clockFace(face)) { throw new Error("Missing clock markup: " + diagnostic.missing); }
        app.tickClock(now, false, app.dateKey(now));
        if (!app.fitClock()) { throw new Error("Clock container has no usable size"); }
        lastClock = Math.floor(now.getTime() / clockUnit());
    }
    function layout(fallbackOnly) {
        var selected = Object.prototype.hasOwnProperty.call(app.faces, app.settings.face) ? app.settings.face : "standby";
        var immersive = view === "clock";
        var face = fallbackOnly ? "standby" : selected;
        var i, failure;
        clockError.hidden = true;
        lastClock = null;
        if (immersive) {
            diagnostic.face = selected;
            diagnostic.status = "Opening";
            fit(true);
        }
        if (face === "flip" && (!immersive || !app.canFlip)) { face = "static"; }
        present(face);
        if (view === "home" || immersive) {
            for (i = 0; i < 2; i += 1) {
                try {
                    renderClock(face);
                    failure = null;
                    break;
                } catch (error) {
                    failure = error;
                    diagnostic.record(face + ": " + error.message);
                    if (face === "standby") { break; }
                    face = "standby";
                    present(face);
                }
            }
            if (immersive) {
                diagnostic.size = app.clockSize();
                diagnostic.status = failure ? "Failed" : (face === selected ? "Ready" : "Fallback: " + app.faces[face]);
            }
            if (failure) {
                if (clock) { clock.hidden = true; }
                clockError.hidden = !immersive;
                if (immersive) { app.el("clock-return").focus(); }
            }
        }
        applyWeather();
    }
    function show(next) {
        var old = view;
        view = next;
        app.cancelFlip();
        showControls(false);
        if (next === "calendar") { app.initCalendar(); }
        if (next === "settings") { app.initSettings(); }
        layout();
        var i;
        for (i = 0; i < navButtons.length; i += 1) {
            if (navButtons[i].getAttribute("data-view") === next) { navButtons[i].setAttribute("aria-current", "page"); }
            else { navButtons[i].removeAttribute("aria-current"); }
        }
        workspace.scrollTop = 0;
        app.refresh();
        if (old === "clock" && next === "home") { navButtons[0].focus(); }
    }
    app.configure = function () { layout(); app.refresh(); };
    app.showReminder = function (text) {
        app.write(notice, text);
        reminder.hidden = false;
    };
    app.el("reminder-dismiss").onclick = function () { reminder.hidden = true; };

    function nextAppearance(now) {
        var limit = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1).getTime();
        if (app.settings.theme !== "auto") { return limit; }
        [app.settings.nightstart, app.settings.nightend].forEach(function (time) {
            var h = +time.slice(0, 2), m = +time.slice(3);
            var date = new Date(now.getFullYear(), now.getMonth(), now.getDate(), h, m).getTime();
            if (date > now.getTime()) { limit = Math.min(limit, date); }
        });
        return limit;
    }
    app.refresh = function () {
        window.clearTimeout(wake);
        if (document[hideKey]) { return; }
        var stamp = Date.now();
        var now = new Date(stamp);
        var day = app.dateKey(now);
        var due = Math.min(nextAppearance(now), app.reminderDeadline(stamp));
        var unit, slot;
        app.appearance(now);
        if (clock && !clock.hidden) {
            unit = clockUnit();
            slot = Math.floor(stamp / unit);
            if (lastClock !== slot) {
                try {
                    app.tickClock(now, lastClock !== null, day);
                    lastClock = slot;
                } catch (error) {
                    diagnostic.record("Clock update: " + error.message);
                    layout(true);
                }
            }
            due = Math.min(due, stamp + unit - stamp % unit);
        }
        if (!calendar.hidden) { app.calendar(now, day); }
        if (smart) {
            app.write(smartEvent, app.smartEvents(day, now));
            app.write(smartWeather, app.settings.smartWeather ? app.weatherSummary(stamp) : "");
        }
        if (weatherNeeded()) { due = Math.min(due, app.weatherTick(stamp)); }
        if (controlsUntil && stamp >= controlsUntil) { showControls(false); }
        if (controlsUntil) { due = Math.min(due, controlsUntil); }
        wake = window.setTimeout(app.refresh, Math.max(20, due - stamp));
    };
    function fit(skipClock) {
        var width = window.innerWidth || document.documentElement.clientWidth;
        var height = window.innerHeight || document.documentElement.clientHeight;
        var standalone = window.navigator.standalone === true ? "standalone-app" : "";
        if (shell.className !== standalone) { shell.className = standalone; }
        if (width === lastWidth && height === lastHeight) { return; }
        lastWidth = width;
        lastHeight = height;
        if (height > 0) { shell.style.height = height + "px"; }
        app.ghostSync();
        if (!skipClock && view === "clock" && !clockError.hidden) { layout(); }
        else if (!skipClock && clock && !clock.hidden) {
            app.cancelFlip();
            if (!app.fitClock() && view === "clock") { layout(true); }
            if (view === "clock") { diagnostic.size = app.clockSize(); }
        }
    }
    function queueFit() {
        window.clearTimeout(fitTimer);
        fitTimer = window.setTimeout(fit, 80);
    }
    function resume() {
        app.ghostSync();
        app.cancelFlip();
        lastClock = null;
        if (view === "clock" && !document[hideKey]) { layout(); }
        else { applyWeather(); }
        fit();
        app.refresh();
    }
    function stepFace(delta) {
        var faces = app.faceNames;
        var index = faces.indexOf(app.settings.face);
        app.setFace(faces[(index + delta + faces.length) % faces.length]);
    }
    function reveal() {
        var elapsed = Date.now() - lastSwipe;
        if (elapsed >= 0 && elapsed < 500) { return; }
        showControls(true);
        app.el("standby-done").focus();
        app.refresh();
    }
    function route(event) {
        var node = event.target;
        var next;
        while (node && node !== event.currentTarget) {
            next = node.getAttribute && node.getAttribute("data-view");
            if (next) { show(next); return true; }
            node = node.parentNode;
        }
        return false;
    }
    function navClick(event) {
        show(this.getAttribute("data-view"));
        if (view === "clock" && touch && clockError.hidden && (!event || event.detail === 0)) { touch.focus(); }
    }
    var n;
    for (n = 0; n < navButtons.length; n += 1) { navButtons[n].onclick = navClick; }
    if (touch) {
        touch.onclick = function (event) {
            event.stopPropagation();
            if (view === "clock" && clockError.hidden) { reveal(); }
            else if (view === "home") { show("clock"); }
        };
    }
    workspace.onclick = function (event) {
        if (view === "clock") {
            if (clockError.hidden) { reveal(); }
        } else { route(event); }
    };
    function returnHome() { show("home"); }
    app.el("standby-done").onclick = returnHome;
    app.el("clock-return").onclick = returnHome;
    app.el("face-prev").onclick = function () { showControls(true); stepFace(-1); };
    app.el("face-next").onclick = function () { showControls(true); stepFace(1); };
    workspace.addEventListener("touchstart", function (event) {
        swipeX = null;
        if (view !== "clock" || event.touches.length !== 1) { return; }
        swipeX = event.touches[0].clientX;
        swipeY = event.touches[0].clientY;
    }, false);
    workspace.addEventListener("touchcancel", function () { swipeX = null; }, false);
    workspace.addEventListener("touchend", function (event) {
        var point = event.changedTouches[0], dx;
        if (!point || swipeX == null || view !== "clock") { return; }
        dx = point.clientX - swipeX;
        swipeX = null;
        if (Math.abs(dx) > 55 && Math.abs(dx) > Math.abs(point.clientY - swipeY) * 1.5) {
            lastSwipe = Date.now();
            event.preventDefault();
            stepFace(dx < 0 ? 1 : -1);
        }
    }, false);
    document.addEventListener("keydown", function (event) {
        if (view === "clock" && (event.key === "Escape" || event.keyCode === 27)) { show("home"); }
    }, false);
    document.addEventListener(hideKey === "hidden" ? "visibilitychange" : "webkitvisibilitychange", resume, false);
    window.addEventListener("resize", queueFit, false);
    window.addEventListener("orientationchange", queueFit, false);
    window.addEventListener("pageshow", resume, false);
    var landing = app.settings.landing;
    fit(true);
    show(landing === "standby" ? "clock" : landing);
}(window.Dashboard));
