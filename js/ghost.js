(function (app) {
    "use strict";
    var pet = app.el("ghost-pet");
    var touch = app.el("ghost-touch");
    var message = app.el("ghost-message");
    var hideKey = "hidden" in document ? "hidden" : "webkitHidden";
    var roamTimer, replyTimer, hopTimer, lastWidth, x = 0;
    var greeted = false;

    function position(next, height) {
        x = next;
        var transform = "translate(" + x + "px," + height + "px)";
        pet.style.webkitTransform = transform;
        pet.style.transform = transform;
    }

    function range() {
        // Leave room for the speech bubble on both sides.
        return Math.max(0, lastWidth - 72 - 88);
    }

    function roam() {
        if (pet.hidden) { return; }
        pet.classList.add("roaming");
        var left = 44;
        var distance = range();
        var next = x < left + distance / 2 ? left + distance : left;
        position(next, -Math.round(Math.random() * 24));
        roamTimer = window.setTimeout(roam, 9000 + Math.round(Math.random() * 5000));
    }

    app.ghostSync = function () {
        var view = app.view();
        var visible = app.settings.ghostPet && !document[hideKey] && (view === "home" || view === "clock");
        if (!visible) {
            window.clearTimeout(roamTimer);
            window.clearTimeout(replyTimer);
            window.clearTimeout(hopTimer);
            pet.className = "";
            pet.hidden = message.hidden = true;
            return;
        }
        var width = window.innerWidth || document.documentElement.clientWidth;
        if (!pet.hidden && lastWidth === width) { return; }
        lastWidth = width;
        window.clearTimeout(roamTimer);
        pet.classList.remove("roaming");
        position(44 + Math.round(range() / 4), 0);
        pet.hidden = false;
        roamTimer = window.setTimeout(roam, 1800);
    };

    touch.onclick = function () {
        var hour = new Date().getHours();
        var replies = ["Boo!", "I'm here for you!", "Let's have a good day!"];
        app.write(message, greeted ? replies[Math.floor(Math.random() * replies.length)] :
            hour < 12 ? "Good morning!" : hour < 18 ? "Good afternoon!" : "Good evening!");
        greeted = true;
        message.hidden = false;
        pet.classList.add("happy");
        window.clearTimeout(replyTimer);
        window.clearTimeout(hopTimer);
        hopTimer = window.setTimeout(function () { pet.classList.remove("happy"); }, 550);
        replyTimer = window.setTimeout(function () { message.hidden = true; }, 3300);
    };
}(window.Dashboard));
