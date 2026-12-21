(function (app) {
    "use strict";

    app.ghostPlaygroundTricks = ["vacuum", "portal", "house", "dragon", "treasure", "music", "dream", "olympics", "antigravity", "kite", "machine", "fourthwall", "shape-shift", "clones", "potions", "mechanical"];
    var potionDeck = [], lastPotion;

    function drawPotion() {
        if (!potionDeck.length) {
            potionDeck = ["giant", "tiny", "rainbow", "reverse", "slime", "clone"];
            for (var i = potionDeck.length - 1; i > 0; i -= 1) {
                var j = Math.floor(Math.random() * (i + 1));
                var item = potionDeck[i];
                potionDeck[i] = potionDeck[j];
                potionDeck[j] = item;
            }
            if (potionDeck[potionDeck.length - 1] === lastPotion) { potionDeck.unshift(potionDeck.pop()); }
        }
        lastPotion = potionDeck.pop();
        return lastPotion;
    }

    app.ghostPlayground = function (name, context) {
        var point = context.point, width = context.width, height = context.height;
        var middle = point(width / 2 - 48, height / 2 - 48);
        var left = point(48, height - 158);
        var right = point(width - 144, height - 158);
        var across = context.x > width / 2 ? left : right;
        var near = context.x > width / 2 ? right : left;
        var topLeft = point(48, 48), topRight = point(width - 144, 48);
        var topAcross = context.x > width / 2 ? topLeft : topRight;
        var corner, partner, entrance, exit, outfit;
        function scene(kind, where) { return {kind:kind, point:where}; }

        if (name === "life-morning") {
            return [
                {name:"wake-up", duration:1500, point:point(147, height - 158), mood:"sleepy", text:"Morning, partner."},
                {name:"breakfast", duration:2400, mood:"happy", prop:"engineer-breakfast", text:"Fuel for the day."},
                {name:"engineer-ready", duration:1800, mood:"determined", prop:"engineer-wrench", effect:"stars", text:"Let's get to work!"}
            ];
        }
        if (name === "life-day" || name === "life-evening") {
            var minute = app.el("analog").hidden ? app.el("digits").getElementsByClassName("digit")[3] : app.el("analog");
            var rect = minute.getBoundingClientRect(), base = app.el("app").getBoundingClientRect();
            var bottomDigit = point(rect.left - base.left + rect.width / 2 - 48, rect.bottom - base.top - 38);
            var topDigit = point(bottomDigit[0], rect.top - base.top - 70);
            return name === "life-day" ? [
                {name:"engineer-ready", duration:1300, point:point(width - 228, height - 158), mood:"determined", prop:"engineer-wrench", text:"Clock maintenance."},
                {name:"climb", duration:1500, point:bottomDigit, mood:"determined", prop:"engineer-wrench"},
                {name:"climb", duration:1500, point:topDigit, mood:"determined", prop:"engineer-wrench", text:"Up we go!"},
                {name:"repair", duration:2100, mood:"laughing", prop:"engineer-wrench", effect:"stars", text:"Running smoothly."}
            ] : [
                {name:"engineer-ready", duration:1400, point:point(width - 230, height - 158), mood:"happy", prop:"engineer-lantern", text:"Evening shift."},
                {name:"winch-work", duration:1900, mood:"determined", prop:"engineer-wrench", effect:"stars", text:"Checking the gears."},
                {name:"sit", duration:2200, mood:"happy", prop:"engineer-lantern", text:"A good day's work."}
            ];
        }
        if (name === "life-night" || name === "life-rest") {
            var bed = point(width - 140, height - 140);
            return name === "life-night" ? [
                {name:"yawn", duration:1500, point:bed, mood:"sleepy", text:"Time to recharge."},
                {name:"sleep-bed", duration:3600, mood:"sleepy", effect:"sleep", text:"Goodnight, partner."}
            ] : [
                {name:"sleep-bed", duration:23000, point:bed, mood:"sleepy", effect:"sleep"}
            ];
        }
        if (name === "life-milestone") {
            return [
                {name:"engineer-ready", duration:1400, point:middle, mood:"startled", prop:"engineer-watch", text:"Another day together!"},
                {name:"celebrate", duration:2400, mood:"laughing", prop:"engineer-watch", effect:"stars", text:"A new keepsake!"}
            ];
        }

        if (name === "life-project") {
            var project = app.ghostLife.projectInfo(new Date());
            corner = point(width * .58, height - 158);
            partner = point(corner[0] - 112, corner[1]);
            return [
                {name:"build", duration:1700, point:partner, mood:"determined", prop:"engineer-wrench", scene:scene(project.art, corner), text:"Today's project: " + project.name},
                {name:"repair", duration:2200, mood:"determined", prop:"engineer-wrench", scene:scene(project.art, corner), effect:"stars", text:"Fitting the pieces..."},
                {name:"celebrate", duration:2100, mood:"laughing", scene:scene(project.nextArt, corner), effect:"stars", text:project.progress + 1 === project.days ? "It's finished!" : "One step closer!"}
            ];
        }
        if (name === "mechanical") {
            var target = app.el("analog").hidden ? app.el("digits").getElementsByClassName("digit")[3] : app.el("analog");
            var targetRect = target.getBoundingClientRect(), shellRect = app.el("app").getBoundingClientRect();
            corner = point(targetRect.left - shellRect.left + targetRect.width / 2 - 48, targetRect.top - shellRect.top + targetRect.height / 2 - 48);
            partner = point(corner[0] - 100, corner[1]);
            return [
                {name:"chase", duration:1400, point:partner, mood:"determined", scene:scene("vault-door", corner), text:"Inside the clock..."},
                {name:"repair", duration:2200, mood:"determined", prop:"engineer-wrench", scene:scene("gears", corner), behind:true, effect:"stars", text:"Checking the hidden gears."},
                {name:"celebrate", duration:1700, mood:"laughing", scene:scene("gears", corner), text:"Tick-tock!"}
            ];
        }
        if (name === "life-discovery" || name === "room-visit") {
            var discovery = name === "life-discovery" ? app.ghostLife.discoveryInfo(new Date()) : app.ghostLife.unlockedRoom(new Date());
            if (!discovery) { return [{name:"sit", duration:1000, mood:"happy"}]; }
            corner = point(width * .63, height * .28);
            partner = point(corner[0] - 100, corner[1]);
            return [
                {name:"confused", duration:1500, point:partner, mood:name === "life-discovery" ? "startled" : "happy", scene:scene("vault-door", corner), text:name === "life-discovery" ? "A hidden door?" : "Back to a secret room."},
                {name:"magic", duration:1700, mood:"determined", prop:"engineer-watch", scene:scene("vault-door", corner), effect:"stars", text:"Unlocking it..."},
                {name:"reappear", duration:2200, mood:"laughing", scene:scene(discovery.artifact, corner), effect:"stars", text:name === "life-discovery" ? "Discovered: " + discovery.name + "!" : "Welcome back, " + discovery.name.toLowerCase() + "!"}
            ];
        }
        if (name === "life-guardian") {
            var visitor = app.ghostLife.guardianKind(new Date());
            corner = point(width * .68, height * .36);
            partner = point(corner[0] - 112, corner[1]);
            return [
                {name:"chase", duration:1400, point:partner, mood:"startled", scene:scene(visitor, corner), text:"A guardian of time!"},
                {name:"visit", duration:2200, mood:"happy", prop:"engineer-watch", scene:scene(visitor, corner), effect:"stars", text:"Sharing a clock story."},
                {name:"laugh", duration:1400, mood:"laughing", scene:scene(visitor, corner), effect:"hearts", text:"Until next time, friend."}
            ];
        }
        if (name === "life-special") {
            var special = app.ghostLife.specialLabel(new Date());
            corner = point(width / 2 + 80, height - 158);
            return [
                {name:"visit", duration:1500, point:point(corner[0] - 112, corner[1]), mood:"laughing", scene:scene("cake", corner), text:"Happy " + special + "!"},
                {name:"celebrate", duration:2400, mood:"laughing", prop:"gift", scene:scene("cake", corner), effect:"stars", fireworks:true, text:"A little celebration for you!"}
            ];
        }
        if (name === "life-watch") {
            return [
                {name:"yawn", duration:1400, point:point(width - 155, height - 150), mood:"sleepy", prop:"engineer-lantern", text:"Night watch."},
                {name:"chase", duration:1600, point:point(width * .2, height * .18), mood:"happy", prop:"engineer-lantern"},
                {name:"fish", duration:2600, mood:"happy", scene:scene("star-chart", point(width * .35, height * .16)), effect:"stars", text:"The stars are still awake."},
                {name:"yawn", duration:1400, point:point(width - 140, height - 140), mood:"sleepy", text:"Back to my pod."}
            ];
        }
        if (name === "life-garden") {
            var gardenSeason = app.ghostLife.season(new Date());
            var gardenKind = app.ghostLife.gardenKind(new Date()) || "sprout";
            corner = point(width * .27, height - 158);
            return [
                {name:"build", duration:1400, point:point(corner[0] - 90, corner[1]), mood:"happy", scene:scene(gardenKind, corner), text:"Garden check."},
                {name:"repair", duration:2000, mood:"determined", prop:gardenSeason === "winter" ? "engineer-lantern" : "umbrella", scene:scene(gardenKind, corner), effect:"stars", text:"A little care every day."},
                {name:"sit", duration:2000, mood:"laughing", scene:scene(gardenKind, corner), effect:"hearts", text:"Growing together."}
            ];
        }

        if (name === "shape-shift") {
            return [
                {name:"magic", duration:1400, point:middle, mood:"determined", prop:"wand", effect:"stars", text:"Shapeshifter spell!"},
                {name:"shape-cat", duration:1700, form:"cat", point:near, mood:"laughing", effect:"hearts", text:"Meow?!"},
                {name:"shape-slime", duration:1850, form:"slime", mood:"laughing", effect:"bubbles", text:"I'm jelly!"},
                {name:"shape-bat", duration:2000, form:"bat", point:topAcross, mood:"startled", effect:"wind", text:"I'm a bat!"},
                {name:"shape-cloud", duration:2100, form:"cloud", point:topAcross === topLeft ? topRight : topLeft, motion:"adventure", mood:"happy", effect:"stars", text:"Puff!"},
                {name:"reappear", duration:1300, mood:"laughing", effect:"hearts", text:"Back to boo!"}
            ];
        }
        if (name === "clones") {
            var splitLeft = point(middle[0] - 125, middle[1]);
            var splitRight = point(middle[0] + 125, middle[1]);
            return [
                {name:"magic", duration:1400, point:middle, mood:"determined", prop:"wand", effect:"stars", text:"Just one little spell..."},
                {name:"clone-pop", duration:1700, mood:"startled", scene:scene("clone-pop", splitLeft), scene2:scene("clone-pop", splitRight), effect:"stars", text:"Wait, there are THREE?!"},
                {name:"clone-chase", duration:1700, point:near, motion:"scamper", mood:"determined", scene:scene("clone-left", left), scene2:scene("clone-right", right), text:"Stop copying me!"},
                {name:"clone-chase", duration:1700, point:across, motion:"scamper", mood:"startled", scene:scene("clone-right", topLeft), scene2:scene("clone-left", topRight), text:"Come back!"},
                {name:"clone-merge", duration:1400, point:middle, mood:"determined", scene:scene("clone-merge", splitLeft), scene2:scene("clone-merge", splitRight), effect:"stars", text:"One ghost again!"},
                {name:"laugh", duration:1400, mood:"laughing", effect:"hearts"}
            ];
        }
        if (name === "potions") {
            corner = point(width * .7, height * .64);
            partner = point(corner[0] - 100, corner[1]);
            var potion = drawPotion();
            var result = {name:"potion-" + potion, duration:2600, mood:"startled", effect:"stars"};
            if (potion === "giant") { result.point = middle; result.text = "GIANT ghost!"; }
            else if (potion === "tiny") { result.text = "I'm tiny!"; result.point = middle; }
            else if (potion === "rainbow") { result.text = "Rainbow potion!"; result.effect = "rainbow"; result.point = middle; }
            else if (potion === "reverse") { result.text = "Gravity went backwards!"; result.point = topAcross; }
            else if (potion === "slime") { result.text = "Oops, I'm slime!"; result.form = "slime"; result.effect = "bubbles"; }
            else {
                result.text = "Double trouble!";
                result.scene = scene("clone-pop", point(partner[0] - 105, partner[1]));
                result.scene2 = scene("clone-pop", point(partner[0] + 105, partner[1]));
            }
            return [
                {name:"potion-mix", duration:1700, point:partner, mood:"determined", prop:"potion", scene:scene("cauldron", corner), effect:"bubbles", text:"What if I mix these?"},
                {name:"potion-sip", duration:1500, mood:"happy", prop:"potion", scene:scene("cauldron", corner), effect:"bubbles", text:"Bottoms up!"},
                result,
                {name:"potion-recover", duration:1500, mood:"laughing", effect:"stars", text:"Phew! Back to normal."}
            ];
        }

        if (name === "vacuum") {
            return [
                {name:"vacuum", duration:1350, point:near, mood:"determined", prop:"vacuum", text:"Dust patrol!"},
                {name:"vacuum", duration:2750, point:across, motion:"flying", mood:"determined", prop:"vacuum", effect:"dust"},
                {name:"celebrate", duration:1650, mood:"laughing", prop:"vacuum", effect:"stars", text:"All clean!"}
            ];
        }
        if (name === "portal") {
            entrance = point(context.x, context.y);
            exit = point(across[0], height * .23);
            return [
                {name:"magic", duration:1700, mood:"determined", prop:"wand", scene:scene("portal", entrance), scene2:scene("portal", exit), text:"Opening portals!"},
                {name:"vanish", duration:960, mood:"startled", scene:scene("portal", entrance), scene2:scene("portal", exit)},
                {name:"reappear", duration:1400, point:exit, motion:"teleport", mood:"laughing", scene:scene("portal", entrance), scene2:scene("portal", exit), effect:"stars", text:"Shortcut!"}
            ];
        }
        if (name === "house") {
            corner = left;
            partner = point(corner[0] + 115, corner[1]);
            return [
                {name:"build", duration:1600, point:partner, mood:"determined", prop:"cloth", scene:scene("house", corner), text:"Building my home!"},
                {name:"build", duration:1800, mood:"happy", prop:"flowers", scene:scene("house", corner), effect:"stars", text:"A little decoration"},
                {name:"sit", duration:2700, mood:"sleepy", prop:"cocoa", scene:scene("house", corner), effect:"hearts", text:"Home sweet home"}
            ];
        }
        if (name === "dragon") {
            partner = point(across[0], height * .52);
            corner = point(partner[0] + (across === left ? 105 : -105), partner[1]);
            return [
                {name:"confused", duration:1300, point:corner, direction:partner[0] < corner[0] ? "left" : "right", mood:"startled", prop:"sword", scene:scene("dragon", partner), text:"A dragon!"},
                {name:"duel", duration:2000, direction:partner[0] < corner[0] ? "left" : "right", mood:"determined", prop:"sword", scene:scene("dragon", partner), effect:"stars", text:"En garde!"},
                {name:"laugh", duration:2250, mood:"laughing", scene:scene("dragon", partner), effect:"hearts", text:"We're friends now!"}
            ];
        }
        if (name === "treasure" || name === "rare-treasure") {
            corner = across;
            partner = point(corner[0] + (across === left ? 100 : -100), corner[1]);
            return [
                {name:"dig", duration:1400, point:partner, mood:"determined", prop:"shovel", effect:"dust", text:"Treasure hunt!"},
                {name:"dig", duration:1800, mood:"determined", prop:"shovel", effect:"dust"},
                {name:"celebrate", duration:2200, mood:"laughing", prop:"coins", scene:scene("chest", corner), effect:"stars", text:"Found gold!", fireworks:name === "rare-treasure"},
                {name:"sit", duration:1300, mood:"happy", prop:name === "rare-treasure" ? "trophy" : "coins", scene:scene("chest", corner), text:name === "rare-treasure" ? "Rare golden treasure!" : "Jackpot!"}
            ];
        }
        if (name === "music") {
            return [
                {name:"concert", duration:2300, mood:"laughing", prop:"guitar", effect:"music", text:"Guitar solo!"},
                {name:"concert", duration:2200, mood:"determined", prop:"drums", effect:"music", text:"Drum break!"},
                {name:"concert", duration:2300, mood:"happy", prop:"piano", effect:"music", text:"A little tune"},
                {name:"dance", duration:1500, mood:"laughing", effect:"hearts", text:"Thank you!"}
            ];
        }
        if (name === "dream") {
            return [
                {name:"nap", duration:4200, mood:"sleepy", effect:"sleep", text:"Zzz..."},
                {name:"dream", duration:2800, mood:"sleepy", prop:"dream", effect:"stars", text:"Sweet dreams"},
                {name:"yawn", duration:1850, mood:"sleepy", effect:"sleep", text:"Just a dream!"}
            ];
        }
        if (name === "olympics") {
            return [
                {name:"race", duration:1350, point:near, mood:"determined", effect:"stars", text:"Ready, set..."},
                {name:"race", duration:1580, point:across, motion:"scamper", mood:"laughing", text:"Go!"},
                {name:"vault", duration:1400, point:topAcross, mood:"determined", prop:"pole", text:"Pole vault!"},
                {name:"tumble", duration:1500, point:middle, motion:"falling", mood:"laughing", text:"Gymnastics!"},
                {name:"celebrate", duration:2200, mood:"laughing", prop:"trophy", effect:"stars", text:"Gold medal!"}
            ];
        }
        if (name === "antigravity") {
            return [
                {name:"climb", duration:1300, point:topAcross, mood:"determined", text:"Gravity off!"},
                {name:"antigravity", duration:2750, point:topAcross === topLeft ? topRight : topLeft, motion:"flying", mood:"happy", text:"Upside down!"},
                {name:"tumble", duration:800, point:across, motion:"falling", mood:"startled", text:"Gravity on!"},
                {name:"land", duration:800, mood:"laughing", effect:"stars"}
            ];
        }
        if (name === "kite") {
            return [
                {name:"kite", duration:1300, point:near, mood:"happy", prop:"kite", effect:"wind", text:"Kite time!"},
                {name:"kite", duration:2750, point:topAcross, motion:"flying", mood:"laughing", prop:"kite", effect:"wind", text:"Ride the wind!"},
                {name:"kite", duration:2750, point:across, motion:"flying", mood:"startled", prop:"kite", effect:"wind", text:"Hang on!"},
                {name:"land", duration:800, mood:"laughing", effect:"stars", text:"Made it!"}
            ];
        }
        if (name === "machine") {
            corner = point(width * .7, height * .55);
            partner = point(corner[0] - 95, corner[1]);
            outfit = ["hat", "flowers", "shades", "scarf"][Math.floor(Math.random() * 4)];
            return [
                {name:"chase", duration:1300, point:partner, mood:"startled", scene:scene("machine", corner), text:"Time machine!"},
                {name:"vanish", duration:960, point:corner, mood:"determined", scene:scene("machine", corner), effect:"stars", text:"Traveling..."},
                {name:"reappear", duration:1450, point:partner, motion:"teleport", mood:"laughing", prop:outfit, scene:scene("machine", corner), effect:"stars", text:"New timeline, new look!"},
                {name:"outfit", duration:1500, mood:"happy", prop:outfit, scene:scene("machine", corner)}
            ];
        }
        if (name === "fourthwall") {
            corner = point(width * .62, height * .14);
            return [
                {name:"chase", duration:1350, point:middle, mood:"happy"},
                {name:"knock", duration:1700, mood:"startled", effect:"knock", text:"Knock knock!"},
                {name:"closeup", duration:2450, mood:"laughing", text:"I'm waving!"},
                {name:"kiss", duration:1800, mood:"happy", effect:"hearts", text:"Mwah!"},
                {name:"doodle", duration:2500, point:point(corner[0] - 90, corner[1] + 10), mood:"determined", prop:"pencil", scene:scene("doodle", corner), text:"A little note for you!"},
                {name:"laugh", duration:1400, mood:"laughing", scene:scene("doodle", corner), effect:"hearts"}
            ];
        }
        if (name === "rare-parade") {
            return [
                {name:"visit", duration:2500, point:middle, mood:"laughing", prop:"friend", scene:scene("friend", left), scene2:scene("friend", right), text:"Rare ghost parade!", fireworks:true},
                {name:"dance", duration:2100, mood:"laughing", prop:"friend", scene:scene("friend", left), scene2:scene("friend", right), effect:"music", fireworks:true}
            ];
        }
        if (name === "rare-comet") {
            return [
                {name:"chase", duration:1400, point:topAcross, mood:"startled", scene:scene("comet", topLeft), text:"A rare comet!"},
                {name:"fish", duration:2800, mood:"determined", prop:"rod", scene:scene("comet", topRight), effect:"stars", text:"Catch a shooting star!"},
                {name:"celebrate", duration:2300, mood:"laughing", prop:"trophy", effect:"stars", fireworks:true, text:"A cosmic surprise!"}
            ];
        }
        return null;
    };
}(window.Dashboard));
