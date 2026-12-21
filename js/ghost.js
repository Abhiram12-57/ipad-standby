(function (app) {
    "use strict";
    var pet = app.el("ghost-pet");
    var touch = app.el("ghost-touch");
    var message = app.el("ghost-message");
    var face = app.el("ghost-face");
    var prop = app.el("ghost-prop");
    var effect = app.el("ghost-effect");
    var tether = app.el("ghost-tether");
    var extraTether = app.el("ghost-tether-extra");
    var crack = app.el("ghost-crack");
    var fireworks = app.el("ghost-fireworks");
    var scene = app.el("ghost-scene");
    var sceneExtra = app.el("ghost-scene-extra");
    var shell = app.el("app");
    var analog = app.el("analog");
    var digits = app.el("digits").getElementsByClassName("digit");
    var hideKey = "hidden" in document ? "hidden" : "webkitHidden";
    var timer, minuteTimer, lastWidth, lastHeight, lastView;
    var x = 0, y = 0, turns = 0, direction = 1, minuteBusy = false;
    var weatherAt = 0, lastWeather = "", nightAt = 0, hourParty = false, midnightParty = false;
    var personality = "playful", greeted = false;
    var preloaded = [];
    var magicShowcase = ["shape-shift", "clones", "potions"];
    var rareKey = "standby.ghost.rare.v1", rareState = app.read(rareKey, null);
    var tugged = [];
    var tricks = [
        {name:"trip", duration:1500, text:"Oops!", mood:"startled", effect:"stars"},
        {name:"tumble", duration:1400, text:"Whoa!", mood:"startled", effect:"stars"},
        {name:"sneeze", duration:1600, text:"Achoo!", mood:"determined"},
        {name:"dance", duration:1950, mood:"laughing", effect:"hearts"},
        {name:"bounce", duration:2100, text:"Boing!", mood:"laughing"},
        {name:"hiccup", duration:1950, text:"Hic!", mood:"startled"},
        {name:"peek", duration:2300, text:"Where'd I go?", mood:"startled"},
        {name:"nap", duration:4000, mood:"sleepy", effect:"sleep"},
        {name:"boo", duration:900, text:"Boo!", mood:"laughing"},
        {name:"fall", adventure:true}, {name:"climb", adventure:true},
        {name:"fish", adventure:true}, {name:"hide", adventure:true},
        {name:"plane", adventure:true}, {name:"butterfly", adventure:true}, {name:"monster", adventure:true},
        {name:"laugh", duration:2200, mood:"laughing", effect:"hearts", text:"Hehe!"},
        {name:"confused", duration:1700, mood:"startled", effect:"confused", text:"Wait..."},
        {name:"cry", duration:1900, mood:"sad", effect:"tears", text:"I dropped my star!"},
        {name:"yawn", duration:1800, mood:"sleepy", effect:"sleep"},
        {name:"blink", adventure:true},
        {name:"cook", adventure:true}, {name:"clean", adventure:true}, {name:"magic", adventure:true},
        {name:"skate", adventure:true}, {name:"balloon", adventure:true}, {name:"ufo", adventure:true},
        {name:"visitor", adventure:true}, {name:"outfit", adventure:true}, {name:"festival", adventure:true},
        {name:"hello", adventure:true}, {name:"crack", adventure:true}
    ];
    app.ghostPlaygroundTricks.forEach(function (name) { tricks.push({name:name, adventure:true}); });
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

    function showScene(node, view) {
        node.hidden = !view;
        if (!view) { return; }
        node.setAttribute("data-scene", view.kind);
        app.ghostWardrobe.paintScene(node, view.kind);
        node.style.left = view.point[0] + "px";
        node.style.top = view.point[1] + "px";
    }

    function decorate(step) {
        face.setAttribute("data-mood", step.mood || (personality === "sleepy" ? "sleepy" : "happy"));
        face.setAttribute("data-form", step.form || "ghost");
        app.ghostWardrobe.dress(face, step);
        prop.hidden = !step.prop;
        effect.hidden = !step.effect;
        if (step.prop) { prop.setAttribute("data-prop", step.prop); }
        if (step.effect) { effect.setAttribute("data-effect", step.effect); }
        if (step.behind) { shell.setAttribute("data-ghost-hide", "true"); }
        else { shell.removeAttribute("data-ghost-hide"); }
        crack.hidden = !step.crack;
        fireworks.hidden = !step.fireworks;
        showScene(scene, step.scene);
        showScene(sceneExtra, step.scene2);
        if (step.crack) {
            crack.style.left = x + 48 + "px";
            crack.style.top = y + 48 + "px";
        }
        app.write(message, step.text || "");
        message.hidden = !step.text;
    }

    function screenPoint(nextX, nextY) {
        return [clamp(nextX, 48, lastWidth - 144), clamp(nextY, 48, lastHeight - 158)];
    }

    function clockRect(node) {
        var rect = node.getBoundingClientRect(), base = shell.getBoundingClientRect();
        return {left:rect.left - base.left, top:rect.top - base.top, width:rect.width, height:rect.height};
    }

    function seasonalProp(now) {
        var month = now.getMonth(), day = now.getDate();
        if ((month === 0 && (day === 1 || day === 26)) || (month === 7 && day === 15) || (month === 11 && day === 25)) { return "hat"; }
        if (month >= 2 && month <= 4) { return "flowers"; }
        if (month >= 5 && month <= 8) { return "shades"; }
        if (month === 9 || month === 10) { return "lamp"; }
        return "scarf";
    }

    function adventures(name) {
        if (name === "wardrobe-show") { return app.ghostWardrobe.adventure({point:screenPoint, x:x, y:y, width:lastWidth, height:lastHeight}); }
        var playground = app.ghostPlayground(name, {point:screenPoint, x:x, y:y, width:lastWidth, height:lastHeight});
        if (playground) { return playground; }
        var point, start, end, top, bottom, colonTop, colonBottom, outfit, food;
        var left = x > lastWidth / 2;
        var edge = left ? 48 : lastWidth - 144;
        var digit = analog && !analog.hidden ? analog : digits[Math.floor(Math.random() * 4)];
        var rect = clockRect(digit);
        var separator = analog && !analog.hidden ? digit : app.el("digits").querySelector(".separator");
        var colon = clockRect(separator);
        top = screenPoint(rect.left + rect.width / 2 - 48, rect.top - 80);
        bottom = screenPoint(rect.left + rect.width / 2 - 48, rect.top + rect.height - 40);
        colonTop = screenPoint(colon.left + colon.width / 2 - 48, rect.top - 64);
        colonBottom = screenPoint(colonTop[0], rect.top + rect.height - 30);
        if (name === "fall") {
            start = screenPoint(x, 48);
            end = screenPoint(x, lastHeight - 158);
            return [
                {name:"climb", duration:1350, mood:"determined", point:start},
                {name:"fall", duration:800, mood:"startled", point:end, motion:"falling", text:"Ahhh!"},
                {name:"land", duration:630, mood:"sad", effect:"stars", text:"Oof!"},
                {name:"dizzy", duration:1700, mood:"startled", effect:"confused"}
            ];
        }
        if (name === "climb") {
            return [
                {name:"climb", duration:1300, point:bottom, mood:"determined"},
                {name:"climb", duration:1350, point:top, mood:"determined", text:"Almost there!"},
                {name:"sit", duration:1450, mood:"laughing", text:"Made it!", effect:"stars"},
                {name:"sit", duration:1250, point:colonTop, mood:"happy"},
                {name:"slide", duration:850, point:colonBottom, motion:"falling", mood:"laughing", text:"Wheee!"}
            ];
        }
        if (name === "fish") {
            return [
                {name:"climb", duration:1300, point:top, mood:"determined"},
                {name:"fish", duration:2850, mood:"happy", prop:"rod", text:"Star fishing..."},
                {name:"celebrate", duration:1800, mood:"laughing", effect:"stars", text:"Caught one!"}
            ];
        }
        if (name === "hide") {
            point = screenPoint(rect.left + rect.width / 2 - 48, rect.top + rect.height * .36);
            return [
                {name:"chase", duration:1300, point:point, mood:"startled", behind:true},
                {name:"hiding", duration:1600, mood:"sleepy", behind:true, text:"..."},
                {name:"boo", duration:900, mood:"laughing", effect:"stars", text:"Found me!"}
            ];
        }
        if (name === "plane") {
            end = screenPoint(edge, 70 + Math.random() * Math.max(0, lastHeight - 300));
            return [
                {name:"plane", duration:2750, point:end, motion:"flying", mood:"laughing", prop:"plane", text:"Takeoff!"},
                {name:"land", duration:700, mood:"startled", effect:"stars", text:"Safe landing!"}
            ];
        }
        if (name === "butterfly") {
            start = screenPoint(edge, lastHeight * .28);
            end = screenPoint(lastWidth / 2 - 48, lastHeight * .57);
            return [
                {name:"chase", duration:2700, point:start, motion:"flying", mood:"happy", prop:"butterfly", text:"Come back!"},
                {name:"chase", duration:2700, point:end, motion:"flying", mood:"laughing", prop:"butterfly"},
                {name:"sit", duration:900, mood:"happy", effect:"hearts"}
            ];
        }
        if (name === "monster") {
            return [
                {name:"confused", duration:900, mood:"startled", prop:"monster", text:"Uh-oh!"},
                {name:"escape", duration:1550, point:screenPoint(edge, lastHeight - 158), motion:"scamper", prop:"monster", mood:"startled", text:"Aaaah!"},
                {name:"laugh", duration:2200, mood:"laughing", effect:"hearts", text:"Just kidding!"}
            ];
        }
        if (name === "cook") {
            var hour = new Date().getHours();
            food = hour < 6 || hour >= 18 ? "cocoa" : "pancakes";
            return [
                {name:"cook", duration:2200, mood:"determined", text:food === "cocoa" ? "Making cocoa..." : "Flipping pancakes...", prop:food},
                {name:"snack", duration:1900, mood:"happy", prop:food, effect:"hearts", text:food === "cocoa" ? "So cozy!" : "Yum!"},
                {name:"laugh", duration:1600, mood:"laughing", text:"Bon appetit!", effect:"stars"}
            ];
        }
        if (name === "clean") {
            start = screenPoint(rect.left - 20, rect.top + rect.height * .25);
            end = screenPoint(rect.left + rect.width - 45, rect.top + rect.height * .52);
            return [
                {name:"clean", duration:1300, point:start, mood:"determined", prop:"cloth", text:"Cleaning time!"},
                {name:"clean", duration:2700, point:end, motion:"flying", mood:"determined", prop:"cloth", effect:"stars"},
                {name:"celebrate", duration:1800, mood:"laughing", effect:"stars", text:"Sparkling clean!"}
            ];
        }
        if (name === "magic") {
            end = screenPoint(edge, lastHeight * .28);
            return [
                {name:"magic", duration:1950, mood:"determined", prop:"wand", effect:"stars", text:"Abracadabra!"},
                {name:"vanish", duration:950, mood:"startled", effect:"stars"},
                {name:"reappear", duration:1300, point:end, motion:"teleport", mood:"laughing", effect:"stars", text:"Ta-da!"},
                {name:"laugh", duration:1600, mood:"laughing", prop:"gift", effect:"hearts"}
            ];
        }
        if (name === "skate") {
            start = screenPoint(x, lastHeight - 158);
            end = screenPoint(edge, lastHeight - 158);
            return [
                {name:"skate", duration:1300, point:start, mood:"happy", prop:"skateboard"},
                {name:"skate", duration:2750, point:end, motion:"flying", mood:"laughing", prop:"skateboard", text:"Watch this!"},
                {name:"ollie", duration:1050, mood:"laughing", prop:"skateboard", effect:"stars"},
                {name:"trip", duration:1500, mood:"startled", text:"Oops!", effect:"confused"}
            ];
        }
        if (name === "balloon") {
            start = screenPoint(x, lastHeight - 158);
            end = screenPoint(x, 48);
            return [
                {name:"balloon", duration:1300, point:start, mood:"happy", prop:"balloon"},
                {name:"balloon", duration:2750, point:end, motion:"flying", mood:"laughing", prop:"balloon", text:"Up, up!"},
                {name:"boo", duration:900, mood:"startled", effect:"stars", text:"POP!"},
                {name:"fall", duration:800, point:start, motion:"falling", mood:"startled"},
                {name:"land", duration:800, mood:"sad", text:"I'm okay!"}
            ];
        }
        if (name === "ufo") {
            start = screenPoint(edge, lastHeight * .2);
            end = screenPoint(lastWidth / 2 - 48, lastHeight * .68);
            return [
                {name:"ufo", duration:2750, point:start, motion:"flying", mood:"laughing", prop:"spaceship", effect:"stars", text:"To the moon!"},
                {name:"ufo", duration:2750, point:end, motion:"flying", mood:"happy", prop:"spaceship", effect:"stars"},
                {name:"land", duration:800, mood:"laughing", text:"Back on Earth!"}
            ];
        }
        if (name === "visitor") {
            return [
                {name:"confused", duration:1250, mood:"startled", prop:"friend", text:"Who's there?"},
                {name:"visit", duration:2600, mood:"laughing", prop:"friend", effect:"hearts", text:"Hello, friend!"},
                {name:"dance", duration:1950, mood:"laughing", prop:"friend", effect:"stars"}
            ];
        }
        if (name === "outfit") {
            outfit = seasonalProp(new Date());
            return [
                {name:"outfit", duration:2300, mood:"laughing", prop:outfit, effect:"stars", text:"How do I look?"},
                {name:"sit", duration:1400, mood:"happy", prop:outfit, effect:"hearts"}
            ];
        }
        if (name === "festival") {
            return [
                {name:"sit", duration:2000, mood:"happy", prop:"lamp", effect:"stars", text:"Little lights!"},
                {name:"celebrate", duration:2200, mood:"laughing", prop:"hat", effect:"stars", text:"Party time!", fireworks:true},
                {name:"laugh", duration:1800, mood:"laughing", prop:"gift", effect:"hearts", text:"For you!"}
            ];
        }
        if (name === "hello" || name === "crack") {
            point = screenPoint(lastWidth / 2 - 48, lastHeight / 2 - 48);
            start = {name:"chase", duration:1350, point:point, mood:"happy"};
            if (name === "hello") {
                return [start, {name:"closeup", duration:2450, mood:"laughing", effect:"hearts", text:"Hieee!"}];
            }
            return [start,
                {name:"zoom-hold", duration:1300, mood:"happy", text:"Peekaboo!"},
                {name:"impact", duration:1250, mood:"startled", crack:true, text:"Bonk!"},
                {name:"magic", duration:1950, mood:"laughing", prop:"wand", effect:"stars", text:"All fixed!"}
            ];
        }
        return [
            {name:"blink", duration:250, mood:"sleepy"},
            {name:"blink", duration:250, mood:"happy"},
            {name:"blink", duration:250, mood:"sleepy"},
            {name:"laugh", duration:1100, mood:"laughing"}
        ];
    }

    function schedule(delay) {
        window.clearTimeout(timer);
        if (active() && !minuteBusy) {
            timer = window.setTimeout(nextAction, delay);
        }
    }

    function perform(action, tapped) {
        window.clearTimeout(timer);
        var steps = action.adventure ? adventures(action.name) : [action];
        function stepAt(index) {
            if (!active() || minuteBusy) { return; }
            var step = steps[index];
            if (!step) {
                pet.className = "roaming";
                decorate({});
                if (action.name === "wardrobe-show") {
                    app.ghostWardrobe.complete(new Date());
                    app.ghostLife.record("costume-" + app.ghostWardrobe.current(), tapped);
                } else { app.ghostLife.record(action.name, tapped); }
                schedule(620 + Math.round(Math.random() * 900));
                return;
            }
            pet.className = step.motion || (step.point ? "adventure" : "roaming");
            // Restart the finite animation and its props on each scene change.
            prop.hidden = effect.hidden = crack.hidden = fireworks.hidden = scene.hidden = sceneExtra.hidden = true;
            void touch.offsetWidth;
            pet.classList.add(step.name);
            decorate(step);
            if (step.point) {
                pet.setAttribute("data-flight", step.point[0] < x ? "left" : "right");
                position(step.point[0], step.point[1]);
            }
            if (step.direction) { pet.setAttribute("data-flight", step.direction); }
            timer = window.setTimeout(function () { stepAt(index + 1); }, step.duration + 60);
        }
        stepAt(0);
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

    function rareAdventure(now) {
        var stamp = now.getTime(), day = app.dateKey(now);
        if (!rareState || rareState.day !== day || typeof rareState.next !== "number" || !isFinite(rareState.next) ||
                typeof rareState.count !== "number" || rareState.count < 0 || rareState.count > 3) {
            rareState = {day:day, count:0, next:stamp + (30 + Math.random() * 60) * 60000};
            app.store(rareKey, rareState);
        }
        if (app.view() !== "clock" || rareState.count >= 3 || stamp < rareState.next || 60000 - stamp % 60000 < 17000) { return null; }
        var events = ["rare-parade", "rare-comet", "rare-treasure"];
        var action = events[Math.floor(Math.random() * events.length)];
        rareState.count += 1;
        rareState.next = stamp + (180 + Math.random() * 180) * 60000;
        app.store(rareKey, rareState);
        return {name:action, adventure:true};
    }

    function nextAction() {
        if (!active() || minuteBusy) { return; }
        var now = new Date(), stamp = now.getTime();
        var weather = app.ghostWeather(stamp);
        var phase = app.ghostLife.phase(now), night = phase === "night", inClock = app.view() === "clock";
        var remaining = 60000 - stamp % 60000;
        var surprise, trick, favorite, routine;
        app.ghostLife.sync(now, inClock);
        app.ghostWardrobe.sync(now, inClock);
        routine = inClock && remaining > 14000 ? app.ghostLife.routine(now) : "";
        personality = night ? "sleepy" : phase === "morning" ? "curious" : phase === "day" ? "mischievous" : "playful";
        pet.setAttribute("data-personality", personality);
        if (weather && !night && (weather !== lastWeather || stamp - weatherAt >= 180000)) {
            weatherAt = stamp;
            lastWeather = weather;
            perform(weather === "wind" ? {name:"kite", adventure:true} : weather === "rain" ?
                {name:"rain", duration:3200, prop:"umbrella", effect:"rain", mood:"happy", text:"Rainy day!"} :
                {name:"shiver", duration:2300, prop:"scarf", effect:"snow", mood:"sleepy", text:"Brrr!"});
        } else if (routine) {
            if (routine === "life-night") { nightAt = stamp; }
            perform({name:routine, adventure:true});
        } else if (!night && (surprise = rareAdventure(now))) {
            perform(surprise);
        } else if (night && inClock) {
            if (stamp - nightAt >= 180000 && remaining > 14000) {
                nightAt = stamp;
                perform({name:"dream", adventure:true});
            } else { perform({name:"life-rest", adventure:true}); }
        } else if (!greeted && inClock) {
            greeted = true;
            perform({name:"hello", adventure:true});
        } else if (inClock && remaining > 14000 && app.ghostWardrobe.current() !== "engineer" && (app.ghostWardrobe.due(now) || turns % 23 === 9)) {
            perform({name:"wardrobe-show", adventure:true});
        } else if (inClock && magicShowcase.length && remaining > 14000) {
            perform({name:magicShowcase.shift(), adventure:true});
        } else if (inClock && turns % 17 === 7 && remaining > 14000 && app.ghostLife.unlockedRoom(now)) {
            perform({name:"room-visit", adventure:true});
        } else if (turns % 2 === 0) { drift(); }
        else {
            if (inClock && turns % 12 === 1 && remaining > 14000) {
                favorite = app.ghostLife.favorite();
                trick = tricks.filter(function (item) { return item.name === favorite; })[0];
            }
            trick = trick || drawTrick();
            // Let the longer magic stories finish before the next clock pull.
            if (app.view() === "clock" && (trick.name === "shape-shift" || trick.name === "clones" || trick.name === "potions") && 60000 - stamp % 60000 <= 14000) {
                deck.push(trick);
                drift();
            } else { perform(trick); }
        }
        if (!weather) { lastWeather = ""; }
        turns += 1;
    }

    function clearPull() {
        tether.hidden = true;
        extraTether.hidden = true;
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
            decorate({mood:"determined"});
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
        decorate({});
        pet.className = "roaming";
        if (hourParty) {
            hourParty = false;
            var midnight = midnightParty;
            midnightParty = false;
            perform({name:"celebrate", duration:midnight ? 4200 : 2600, mood:"laughing", prop:"hat", effect:"stars", fireworks:midnight, text:midnight ? "Happy midnight!" : "Happy new hour!"});
        } else { schedule(1000); }
        scheduleMinute();
    }

    function attachTether(target, line) {
        var gripX = target.x + 48;
        var gripY = target.y + (target.up ? 68 : 31);
        var dx = gripX - target.anchorX, dy = gripY - target.anchorY;
        var length = Math.sqrt(dx * dx + dy * dy);
        var rotation = "rotate(" + Math.atan2(dy, dx) + "rad)";
        line.style.left = target.anchorX + "px";
        line.style.top = target.anchorY + "px";
        line.style.width = length + "px";
        line.style.webkitTransform = rotation;
        line.style.transform = rotation;
        line.hidden = false;
    }

    app.ghostMinute = function (now, changed, mode) {
        if (!active() || app.view() !== "clock") { return; }
        app.ghostLife.sync(now, true);
        app.ghostWardrobe.sync(now, true);
        var target = targetFor(now);
        if (!target) { return; }
        window.clearTimeout(timer);
        window.clearTimeout(minuteTimer);
        minuteBusy = true;
        hourParty = now.getMinutes() === 0;
        midnightParty = hourParty && now.getHours() === 0;
        clearPull();
        pet.className = target.up ? "pulling-up" : "pulling";
        if (hourParty) { pet.classList.add("hour-pull"); }
        position(target.x, target.y);
        decorate({mood:"determined", text:hourParty ? "Big hour!" : "Heave-ho!"});
        attachTether(target, tether);
        if (hourParty && changed.length > 1) {
            var first = clockRect(changed[0].cell);
            attachTether({anchorX:first.left + first.width / 2, anchorY:first.top + (target.up ? 0 : first.height), x:target.x, y:target.y, up:target.up}, extraTether);
        }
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
        app.ghostLife.sync(new Date(), visible && view === "clock");
        app.ghostWardrobe.sync(new Date(), visible && view === "clock");
        if (!visible) {
            window.clearTimeout(timer);
            window.clearTimeout(minuteTimer);
            clearPull();
            minuteBusy = false;
            hourParty = false;
            midnightParty = false;
            pet.className = "";
            decorate({});
            pet.hidden = message.hidden = true;
            return;
        }
        if (!pet.hidden && lastWidth === width && lastHeight === height && lastView === viewKey) { return; }
        if (!preloaded.length) {
            ["assets/pets/engineer-props.png", "assets/pets/engineer-adventures.png", "assets/pets/engineer-playground.png", "assets/pets/engineer-moods.png", "assets/pets/engineer-magic.png", "assets/pets/engineer-workshop.png", "assets/pets/engineer-world.png"].forEach(function (url) {
                var image = new Image();
                image.src = url;
                preloaded.push(image);
            });
        }
        lastWidth = width;
        lastHeight = height;
        lastView = viewKey;
        window.clearTimeout(timer);
        window.clearTimeout(minuteTimer);
        clearPull();
        minuteBusy = false;
        hourParty = false;
        midnightParty = false;
        pet.className = "";
        decorate({});
        var start = waypoints()[5];
        position(start[0], start[1]);
        pet.hidden = false;
        schedule(900);
        scheduleMinute();
    };

    touch.onclick = function () {
        if (!minuteBusy) { perform(drawTrick(), true); }
    };
}(window.Dashboard));
