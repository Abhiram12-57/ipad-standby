(function (app) {
    "use strict";
    var pet = app.el("ghost-pet");
    var touch = app.el("ghost-touch");
    var message = app.el("ghost-message");
    var tether = app.el("ghost-tether");
    var shell = app.el("app");
    var analog = app.el("analog");
    var digits = app.el("digits").getElementsByClassName("digit");
    var hideKey = "hidden" in document ? "hidden" : "webkitHidden";
    var timer, minuteTimer, lastWidth, lastHeight, lastView;
    var x = 0, y = 0, turns = 0, direction = 1, minuteBusy = false;
    var tugged = [];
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

    function clamp(value, min, max) {
        return Math.max(min, Math.min(value, Math.max(min, max)));
    }

    function position(nextX, nextY) {
        x = Math.round(nextX);
        y = Math.round(nextY);
        var transform = "translate(" + x + "px," + y + "px)";
        pet.style.webkitTransform = transform;
        pet.style.transform = transform;
    }

    function waypoints() {
        // Follow the edges of the display, leaving the main time unobscured.
        var left = 48, right = Math.max(left, lastWidth - 144);
        var top = 48, bottom = Math.max(top, lastHeight - 158);
        var midX = (left + right) / 2, midY = (top + bottom) / 2;
        return [[left, top], [midX, top], [right, top], [right, midY],
            [right, bottom], [midX, bottom], [left, bottom], [left, midY]];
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

    function active() {
        return !pet.hidden && !document[hideKey];
    }

    function schedule(delay) {
        window.clearTimeout(timer);
        if (active() && !minuteBusy) {
            timer = window.setTimeout(nextAction, delay);
        }
    }

    function perform(action) {
        window.clearTimeout(timer);
        pet.className = "roaming";
        // Restart the sprite animation even when tapped twice quickly.
        void touch.offsetWidth;
        pet.classList.add(action.name);
        app.write(message, action.text || "");
        message.hidden = !action.text;
        timer = window.setTimeout(function () {
            pet.className = "roaming";
            message.hidden = true;
            schedule(700 + Math.round(Math.random() * 1000));
        }, action.duration + 60);
    }

    function drift() {
        var points = waypoints(), nearest = 0, minDistance = Infinity;
        for (var i = 0; i < points.length; i += 1) {
            var dx = x - points[i][0], dy = y - points[i][1];
            var distance = dx * dx + dy * dy;
            if (distance < minDistance) {
                nearest = i;
                minDistance = distance;
            }
        }
        var target = points[(nearest + direction + points.length) % points.length];
        if (turns % 16 === 14 && Math.random() < .6) { direction = -direction; }
        perform({name:"drift", duration:3000});
        position(target[0], target[1]);
    }

    function nextAction() {
        if (!active() || minuteBusy) { return; }
        if (turns % 2 === 0) { drift(); }
        else { perform(drawTrick()); }
        turns += 1;
    }

    function clearPull() {
        tether.hidden = true;
        tugged.forEach(function (item) {
            item.node.removeAttribute("data-ghost-tug");
            if (item.old && item.old.parentNode) { item.old.parentNode.removeChild(item.old); }
        });
        tugged.length = 0;
    }

    function targetFor(now) {
        var isAnalog = analog && !analog.hidden;
        var target = isAnalog ? analog : digits[3];
        if (!target) { return null; }
        var rect = target.getBoundingClientRect();
        var base = shell.getBoundingClientRect();
        if (!rect.width || !rect.height) { return null; }
        var anchorX = rect.left - base.left + rect.width / 2;
        var anchorY = rect.bottom - base.top;
        if (isAnalog) {
            var angle = now.getMinutes() * Math.PI / 30;
            anchorX += Math.sin(angle) * rect.width * .36;
            anchorY = rect.top - base.top + rect.height / 2 - Math.cos(angle) * rect.height * .36;
        }
        var pullUp = anchorY + 125 > lastHeight;
        if (pullUp && !isAnalog) { anchorY = rect.top - base.top; }
        var offset = anchorX > lastWidth / 2 ? -28 : 28;
        return {
            anchorX:anchorX, anchorY:anchorY, up:pullUp, dial:isAnalog ? target : null,
            x:clamp(anchorX - 48 + offset, 48, lastWidth - 144),
            y:clamp(anchorY + (pullUp ? -115 : 18), 44, lastHeight - 126)
        };
    }

    function scheduleMinute() {
        window.clearTimeout(minuteTimer);
        if (!active() || app.view() !== "clock") { return; }
        var now = Date.now();
        var boundary = (Math.floor(now / 60000) + 1) * 60000;
        minuteTimer = window.setTimeout(function () {
            if (!active() || app.view() !== "clock") { return; }
            var target = targetFor(new Date(boundary));
            if (!target) {
                minuteTimer = window.setTimeout(scheduleMinute, Math.max(100, boundary - Date.now() + 100));
                return;
            }
            window.clearTimeout(timer);
            minuteBusy = true;
            clearPull();
            message.hidden = true;
            pet.className = "approaching";
            position(target.x, target.y);
            // Resume ordinary play if the clock was refreshed or the minute was skipped.
            minuteTimer = window.setTimeout(finishMinute, Math.max(1500, boundary - Date.now() + 1800));
        }, Math.max(0, boundary - now - 1700));
    }

    function finishMinute() {
        window.clearTimeout(minuteTimer);
        clearPull();
        minuteBusy = false;
        message.hidden = true;
        pet.className = "roaming";
        schedule(1000);
        scheduleMinute();
    }

    function attachTether(target) {
        var gripX = target.x + 48;
        var gripY = target.y + (target.up ? 68 : 31);
        var dx = gripX - target.anchorX, dy = gripY - target.anchorY;
        var length = Math.sqrt(dx * dx + dy * dy);
        var rotation = "rotate(" + Math.atan2(dy, dx) + "rad)";
        tether.style.left = target.anchorX + "px";
        tether.style.top = target.anchorY + "px";
        tether.style.width = length + "px";
        tether.style.webkitTransform = rotation;
        tether.style.transform = rotation;
        tether.hidden = false;
    }

    app.ghostMinute = function (now, changed, mode) {
        if (!active() || app.view() !== "clock") { return; }
        var target = targetFor(now);
        if (!target) { return; }
        window.clearTimeout(timer);
        window.clearTimeout(minuteTimer);
        minuteBusy = true;
        clearPull();
        pet.className = target.up ? "pulling-up" : "pulling";
        position(target.x, target.y);
        app.write(message, "Heave-ho!");
        message.hidden = false;
        attachTether(target);
        if (target.dial) {
            target.dial.setAttribute("data-ghost-tug", "hand");
            tugged.push({node:target.dial});
        } else {
            changed.forEach(function (item) {
                var old;
                if (mode === "off" && item.old) {
                    old = app.make("span", item.old, item.cell);
                    old.className = "ghost-old-value";
                    old.setAttribute("aria-hidden", "true");
                }
                item.cell.setAttribute("data-ghost-tug", mode !== "off" ? "flip" : target.up ? "roll-up" : "roll");
                tugged.push({node:item.cell, old:old});
            });
        }
        minuteTimer = window.setTimeout(finishMinute, 1320);
    };

    app.ghostSync = function () {
        var view = app.view();
        var visible = app.settings.ghostPet && !document[hideKey] && (view === "home" || view === "clock");
        var width = window.innerWidth || document.documentElement.clientWidth;
        var height = window.innerHeight || document.documentElement.clientHeight;
        var viewKey = view + ":" + app.settings.face;
        if (!visible) {
            window.clearTimeout(timer);
            window.clearTimeout(minuteTimer);
            clearPull();
            minuteBusy = false;
            pet.className = "";
            pet.hidden = message.hidden = true;
            return;
        }
        if (!pet.hidden && lastWidth === width && lastHeight === height && lastView === viewKey) { return; }
        lastWidth = width;
        lastHeight = height;
        lastView = viewKey;
        window.clearTimeout(timer);
        window.clearTimeout(minuteTimer);
        clearPull();
        minuteBusy = false;
        pet.className = "";
        message.hidden = true;
        var start = waypoints()[5];
        position(start[0], start[1]);
        pet.hidden = false;
        schedule(900);
        scheduleMinute();
    };

    touch.onclick = function () {
        if (!minuteBusy) { perform(drawTrick()); }
    };
}(window.Dashboard));
