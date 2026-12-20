(function (app) {
    "use strict";
    var pet = app.el("ghost-pet");
    var touch = app.el("ghost-touch");
    var message = app.el("ghost-message");
    var hideKey = "hidden" in document ? "hidden" : "webkitHidden";
    var timer, lastWidth, x = 0, turns = 0;
    var tricks = [
        {name:"trip", duration:1500, text:"Oops!"},
        {name:"tumble", duration:1400, text:"Whoa!"},
        {name:"sneeze", duration:1600, text:"Achoo!"},
        {name:"dance", duration:1950},
        {name:"bounce", duration:2100, text:"Boing!"},
        {name:"hiccup", duration:1950, text:"Hic!"},
        {name:"peek", duration:2300, text:"Where'd I go?"},
        {name:"nap", duration:4000, text:"Zzz..."},
        {name:"boo", duration:900, text:"Boo!"}
    ];
    var deck = [];
    var lastTrick;

    function position(next, height) {
        x = next;
        var transform = "translate(" + x + "px," + height + "px)";
        pet.style.webkitTransform = transform;
        pet.style.transform = transform;
    }

    function range() {
        // Reserve room for the speech bubble and sideways tricks at both edges.
        return Math.max(0, lastWidth - 96 - 96);
    }

    function drawTrick() {
        if (!deck.length) {
            deck = tricks.slice();
            // Avoid repeating a trick across two shuffled rounds.
            for (var i = deck.length - 1; i > 0; i -= 1) {
                var j = Math.floor(Math.random() * (i + 1));
                var item = deck[i];
                deck[i] = deck[j];
                deck[j] = item;
            }
            if (deck[deck.length - 1] === lastTrick) {
                deck.unshift(deck.pop());
            }
        }
        lastTrick = deck.pop();
        return lastTrick;
    }

    function schedule(delay) {
        window.clearTimeout(timer);
        if (!pet.hidden && !document[hideKey]) {
            timer = window.setTimeout(nextAction, delay);
        }
    }

    function perform(action) {
        window.clearTimeout(timer);
        pet.className = "roaming";
        // Flush the previous animation so repeated taps can trigger it again.
        void touch.offsetWidth;
        pet.classList.add(action.name);
        app.write(message, action.text || "");
        message.hidden = !action.text;
        timer = window.setTimeout(function () {
            pet.className = "roaming";
            message.hidden = true;
            schedule(700 + Math.round(Math.random() * 1300));
        }, action.duration + 60);
    }

    function drift() {
        var left = 48, distance = range();
        var target = x < left + distance / 2 ? left + distance : left;
        perform({name:"drift", duration:3000});
        position(target, -Math.round(Math.random() * 20));
    }

    function nextAction() {
        if (pet.hidden || document[hideKey]) { return; }
        if (turns % 3 === 0) { drift(); }
        else { perform(drawTrick()); }
        turns += 1;
    }

    app.ghostSync = function () {
        var view = app.view();
        var visible = app.settings.ghostPet && !document[hideKey] && (view === "home" || view === "clock");
        if (!visible) {
            window.clearTimeout(timer);
            pet.className = "";
            pet.hidden = message.hidden = true;
            return;
        }
        var width = window.innerWidth || document.documentElement.clientWidth;
        if (!pet.hidden && lastWidth === width) { return; }
        lastWidth = width;
        window.clearTimeout(timer);
        pet.className = "";
        message.hidden = true;
        position(48 + Math.round(range() / 4), 0);
        pet.hidden = false;
        schedule(900);
    };

    touch.onclick = function () {
        perform(drawTrick());
    };
}(window.Dashboard));
