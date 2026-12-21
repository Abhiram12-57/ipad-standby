(function (app) {
    "use strict";
    var world = app.el("ghost-world"), status = app.el("ghost-costume-status");
    var key = "standby.ghost.wardrobe.v1", state = app.read(key, null), selected = "engineer";
    var costumes = {
        doom:["comics",0,0,"runes","Arcane armor surge!"],
        thor:["comics",1,0,"thunder","Thunder hammer!"],
        ironman:["comics",2,0,"tech","Repulsor flight!"],
        batman:["comics",3,0,"shadow","Night patrol!"],
        spiderman:["comics",0,1,"web","Web swing!"],
        strange:["comics",1,1,"arcane","Mystic portal!"],
        moonknight:["comics",2,1,"moon","Moonlight dash!"],
        ghostrider:["comics",3,1,"flame","A trail of fire!"],
        blackpanther:["comics",0,2,"shadow","Vibranium pounce!"],
        loki:["comics",1,2,"illusion","A little illusion!"],
        venom:["comics",2,2,"shadow","Symbiote surge!"],
        silversurfer:["comics",3,2,"cosmic","Cosmic surf!"],
        superman:["dc",0,0,"cosmic","Up, up and away!"],
        flash:["dc",1,0,"code","Lightning-fast dash!"],
        greenlantern:["dc",2,0,"runes","Green light construct!"],
        aquaman:["dc",0,1,"water","Ocean current!"],
        wonderwoman:["dc",1,1,"earth","Golden defense!"],
        joker:["dc",2,1,"illusion","A mischievous trick!"],
        cryo:["elements",0,0,"ice","Frozen crystals!"],
        electro:["elements",1,0,"thunder","Stormblade!"],
        hydro:["elements",2,0,"water","Tidal flourish!"],
        anemo:["elements",3,0,"wind","Ride the wind!"],
        geo:["elements",0,1,"earth","Stone shield!"],
        pyro:["elements",1,1,"flame","Ember burst!"],
        dendro:["elements",2,1,"nature","Forest bloom!"],
        abyss:["elements",3,1,"arcane","Abyss vortex!"],
        vader:["cinema",0,0,"force","Force levitation!"],
        jedi:["cinema",1,0,"cosmic","Find your balance."],
        indy:["cinema",2,0,"explore","An expedition!"],
        neo:["cinema",0,1,"code","Reality glitch!"],
        ghostbusters:["cinema",1,1,"tech","Spectral scan!"],
        roadwarrior:["cinema",2,1,"earth","Desert dash!"]
    };
    var atlasSize = {comics:[4,3], dc:[3,2], elements:[4,2], cinema:[3,2]};
    var ids = Object.keys(costumes);

    function valid(id) { return Object.prototype.hasOwnProperty.call(costumes, id); }

    function shuffle(previous) {
        var bag = ids.slice();
        for (var i = bag.length - 1; i > 0; i -= 1) {
            var j = Math.floor(Math.random() * (i + 1)), item = bag[i];
            bag[i] = bag[j];
            bag[j] = item;
        }
        if (bag[bag.length - 1] === previous) { bag.unshift(bag.pop()); }
        return bag;
    }

    function choose(now) {
        var day = app.dateKey(now);
        if (!state || typeof state !== "object" || !valid(state.current) || !Array.isArray(state.bag)) {
            state = {day:"", current:"", bag:[]};
        }
        if (state.day !== day || !valid(state.current)) {
            var previous = state.current, seen = {};
            state.bag = state.bag.filter(function (id) {
                if (!valid(id) || id === previous || seen[id]) { return false; }
                seen[id] = true;
                return true;
            });
            if (!state.bag.length) { state.bag = shuffle(previous); }
            state.current = state.bag.pop();
            state.day = day;
            app.store(key, state);
        }
        var preference = app.settings.ghostCostume;
        selected = preference === "auto" || !preference ? state.current : valid(preference) ? preference : "engineer";
        return selected;
    }

    function paint(node, id) {
        if (!node || node.getAttribute("data-costume") === id) { return; }
        node.setAttribute("data-costume", id);
        if (!valid(id)) {
            node.style.backgroundImage = node.style.backgroundSize = node.style.backgroundPosition = "";
            return;
        }
        var item = costumes[id], size = atlasSize[item[0]];
        node.style.backgroundImage = "url(assets/pets/wardrobe-" + item[0] + ".png)";
        node.style.backgroundSize = size[0] * 100 + "% " + size[1] * 100 + "%";
        node.style.backgroundPosition = (item[1] * 100 / (size[0] - 1)) + "% " +
            (item[2] * 100 / (size[1] - 1)) + "%";
    }

    function refreshPreview() {
        var preview = app.el("wardrobe-preview"), label = app.el("wardrobe-preview-label");
        if (!preview || !label) { return; }
        var id = choose(new Date());
        paint(preview, id);
        app.write(label, (app.settings.ghostCostume === "auto" ? "Today's outfit: " : "") + app.wardrobeNames[id]);
    }

    function sync(now, enabled) {
        var id = choose(now), theme = valid(id) ? costumes[id][3] : "";
        if (enabled && theme) {
            world.setAttribute("data-costume-theme", theme);
            status.hidden = false;
            app.write(status, app.wardrobeNames[id]);
        } else {
            world.removeAttribute("data-costume-theme");
            status.hidden = true;
        }
    }

    function dress(node, step) {
        var resting = step.name === "sleep-bed" || step.name === "nap" || step.name === "dream";
        paint(node, (step.form && step.form !== "ghost") || resting ? "engineer" : selected);
    }

    function due(now) {
        return valid(selected) && (state.powerDay !== app.dateKey(now) || state.powerOutfit !== selected);
    }

    function complete(now) {
        if (!valid(selected)) { return; }
        state.powerDay = app.dateKey(now);
        state.powerOutfit = selected;
        app.store(key, state);
    }

    function adventure(context) {
        if (!valid(selected)) { return [{name:"sit", duration:1000, mood:"happy"}]; }
        var item = costumes[selected], theme = item[3], effect = "wardrobe-" + theme;
        var point = context.point, width = context.width, height = context.height;
        var middle = point(width / 2 - 48, height * .58);
        var otherSide = point(context.x > width / 2 ? 48 : width - 144, height * .28);
        var power = {name:"power-" + theme, duration:2700, mood:"determined", effect:effect, text:item[4]};
        var floating = ["tech","cosmic","wind","web","moon","force","water"];
        if (floating.indexOf(theme) !== -1) { power.point = otherSide; power.motion = "flying"; }
        if (theme === "shadow" || theme === "code" || theme === "explore") { power.point = otherSide; power.motion = "scamper"; power.duration = 1750; }
        if (theme === "arcane") {
            power.scene = {kind:"portal", point:point(middle[0] - 115,middle[1])};
            power.scene2 = {kind:"portal", point:point(middle[0] + 115,middle[1])};
        }
        if (theme === "illusion") {
            power.scene = {kind:"clone-pop", point:point(middle[0] - 115,middle[1])};
            power.scene2 = {kind:"clone-pop", point:point(middle[0] + 115,middle[1])};
        }
        if (theme === "explore") { power.scene = {kind:"chest", point:otherSide}; }
        return [
            {name:"wardrobe-charge", duration:1450, point:middle, mood:"determined", effect:effect, text:app.wardrobeNames[selected]},
            power,
            {name:"wardrobe-land", duration:1450, mood:"laughing", effect:"stars", text:"All in a day's work!"}
        ];
    }

    app.ghostWardrobe = {sync:sync, dress:dress, due:due, complete:complete, adventure:adventure, refreshPreview:refreshPreview,
        paintScene:function (node, kind) { paint(node, kind.indexOf("clone-") === 0 ? selected : "engineer"); },
        current:function () { return selected; }};
}(window.Dashboard));
