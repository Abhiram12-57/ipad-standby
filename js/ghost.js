(function (app) {
    "use strict";
    var pet = app.el("ghost-pet");
    var touch = app.el("ghost-touch");
    var message = app.el("ghost-message");
    var panel = app.el("ghost-panel");
    var reply = app.el("ghost-reply");
    var sleepAction = app.el("ghost-sleep-action");
    var clockAction = app.el("ghost-clock-action");
    var hideKey = "hidden" in document ? "hidden" : "webkitHidden";
    var roamTimer, replyTimer, hopTimer, lastWidth, lastView, x = 0;
    var greeted = false, sleeping = false, trips = 0;

    function position(next, height) {
        x = next;
        var transform = "translate(" + x + "px," + height + "px)";
        pet.style.webkitTransform = transform;
        pet.style.transform = transform;
    }

    function range() {
        // Reserve space for the speech bubble on either end of the screen.
        return Math.max(0, lastWidth - 96 - 96);
    }

    function say(text) {
        app.write(message, text);
        message.hidden = false;
        window.clearTimeout(replyTimer);
        replyTimer = window.setTimeout(function () { message.hidden = true; }, 4000);
    }

    function animate(name) {
        pet.classList.remove("happy");
        pet.classList.remove("dance");
        window.clearTimeout(hopTimer);
        // Restart the short animation even when tapped twice quickly.
        void touch.offsetWidth;
        pet.classList.add(name);
        hopTimer = window.setTimeout(function () { pet.classList.remove(name); }, 800);
    }

    function scheduleRoam(delay) {
        window.clearTimeout(roamTimer);
        if (!pet.hidden && panel.hidden && !sleeping) {
            roamTimer = window.setTimeout(roam, delay);
        }
    }

    function roam() {
        if (pet.hidden || !panel.hidden || sleeping) { return; }
        pet.classList.add("roaming");
        var left = 48;
        var distance = range();
        var next = x < left + distance / 2 ? left + distance : left;
        position(next, -Math.round(Math.random() * 24));
        trips += 1;
        if (trips % 6 === 0) {
            var lines = ["Boo!", "Hope your day is going well!", "Time for a little stretch.", "I'm keeping you company."];
            say(lines[Math.floor(Math.random() * lines.length)]);
        }
        scheduleRoam(9000 + Math.round(Math.random() * 5000));
    }

    function closePanel() {
        panel.hidden = true;
        touch.setAttribute("aria-expanded", "false");
        scheduleRoam(1800);
    }

    function greeting() {
        var hour = new Date().getHours();
        return hour < 12 ? "Good morning!" : hour < 18 ? "Good afternoon!" : "Good evening!";
    }

    function openPanel() {
        window.clearTimeout(roamTimer);
        message.hidden = true;
        panel.hidden = false;
        touch.setAttribute("aria-expanded", "true");
        app.write(clockAction, app.view() === "clock" ? "Dashboard" : "Fullscreen clock");
        app.write(reply, sleeping ? "Zzz... Wake me whenever you need me." :
            greeted ? "What can I do for you?" : greeting() + " How can I help?");
        greeted = true;
        if (!sleeping) { animate("happy"); }
    }

    app.ghostSync = function () {
        var view = app.view();
        var visible = app.settings.ghostPet && !document[hideKey] && (view === "home" || view === "clock");
        if (!visible) {
            window.clearTimeout(roamTimer);
            window.clearTimeout(replyTimer);
            window.clearTimeout(hopTimer);
            pet.className = sleeping ? "sleeping" : "";
            pet.hidden = message.hidden = panel.hidden = true;
            touch.setAttribute("aria-expanded", "false");
            lastView = view;
            return;
        }
        if (lastView !== view) { closePanel(); }
        lastView = view;
        var width = window.innerWidth || document.documentElement.clientWidth;
        if (!pet.hidden && lastWidth === width) { return; }
        lastWidth = width;
        window.clearTimeout(roamTimer);
        pet.classList.remove("roaming");
        position(48 + Math.round(range() / 4), 0);
        pet.hidden = false;
        scheduleRoam(1800);
    };

    function timeAndDate() {
        var now = new Date(), hour = now.getHours();
        var time = app.settings.format === "24" ? app.pad(hour) + ":" + app.pad(now.getMinutes()) :
            (hour % 12 || 12) + ":" + app.pad(now.getMinutes()) + (hour >= 12 ? " PM" : " AM");
        return time + " · " + app.weekdays[now.getDay()] + ", " + now.toLocaleDateString();
    }

    function toggleSleep() {
        sleeping = !sleeping;
        if (sleeping) {
            pet.classList.add("sleeping");
            window.clearTimeout(roamTimer);
        } else {
            pet.classList.remove("sleeping");
            animate("happy");
        }
        app.write(sleepAction, sleeping ? "Wake up" : "Take a nap");
        app.write(reply, sleeping ? "Goodnight! I'll rest until you wake me." : "I'm awake and ready to help!");
    }

    touch.onclick = function () {
        if (panel.hidden) { openPanel(); }
        else { closePanel(); }
    };
    app.el("ghost-close").onclick = function () { closePanel(); touch.focus(); };
    panel.onclick = function (event) {
        var action = event.target.getAttribute("data-ghost-action");
        var now = new Date();
        var text, index, next;
        if (!action) { return; }
        if (action === "time") { text = timeAndDate(); }
        else if (action === "event") { text = app.smartEvents(app.dateKey(now), now); }
        else if (action === "forecast") {
            text = app.weatherSummary(now.getTime()) || "Open Weather to get the latest report.";
        } else if (action === "play") {
            if (sleeping) { toggleSleep(); }
            animate("dance");
            text = "Boo! Look at my little dance.";
        } else if (action === "sleep") { toggleSleep(); }
        else if (action === "face") {
            index = app.faceNames.indexOf(app.settings.face);
            next = app.faceNames[(index + 1) % app.faceNames.length];
            app.setFace(next);
            text = "Clock face: " + app.faces[next];
        } else {
            closePanel();
            app.openView(action === "clock" && app.view() === "clock" ? "home" : action);
        }
        if (text) { app.write(reply, text); }
    };
    document.addEventListener("keydown", function (event) {
        if (!panel.hidden && (event.key === "Escape" || event.keyCode === 27)) {
            event.stopImmediatePropagation();
            closePanel();
            touch.focus();
        }
    }, false);
}(window.Dashboard));
