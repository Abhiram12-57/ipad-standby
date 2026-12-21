(function (app) {
    "use strict";
    var world = app.el("ghost-world"), clock = app.el("clock"), status = app.el("ghost-life-status");
    var collection = app.el("ghost-collection"), projectArt = app.el("ghost-project-art");
    var projectStatus = app.el("ghost-project-status"), garden = app.el("ghost-garden"), built = app.el("ghost-built");
    var key = "standby.ghost.life.v1", state = app.read(key, null);
    var dirty = false, savedAt = 0, rendered = "";
    var phaseNames = {morning:"Morning", day:"Afternoon", evening:"Evening", night:"Night"};
    var projects = [
        {id:"robot", name:"Clockwork robot", days:3, frame:"robot-frame", finished:"robot"},
        {id:"telescope", name:"Telescope", days:4, frame:"telescope-frame", finished:"telescope"},
        {id:"rocket", name:"Miniature rocket", days:5, frame:"rocket-frame", finished:"rocket"}
    ];
    var discoveries = [
        {id:"gear-chamber", age:2, name:"Secret gear chamber", artifact:"gears"},
        {id:"observatory", age:4, name:"Hidden observatory", artifact:"star-chart"},
        {id:"crystal-vault", age:7, name:"Crystal vault", artifact:"crystal"}
    ];

    function ordinal(day) {
        if (typeof day !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(day)) { return NaN; }
        var parts = day.split("-");
        return Math.floor(Date.UTC(+parts[0], +parts[1] - 1, +parts[2]) / 86400000);
    }

    function save(force) {
        if (dirty && (force || Date.now() - savedAt >= 60000)) {
            if (app.store(key, state)) { dirty = false; savedAt = Date.now(); }
        }
    }

    function phase(now) {
        var time = app.pad(now.getHours()) + ":" + app.pad(now.getMinutes());
        var start = app.settings.nightstart, end = app.settings.nightend;
        var night = start < end ? time >= start && time < end : start !== end && (time >= start || time < end);
        return night ? "night" : now.getHours() < 12 ? "morning" : now.getHours() < 18 ? "day" : "evening";
    }

    function season(now) {
        var month = now.getMonth();
        return month === 11 || month < 2 ? "winter" : month < 4 ? "spring" :
            month < 5 ? "summer" : month < 9 ? "monsoon" : "autumn";
    }

    function ensure(now) {
        var today = app.dateKey(now);
        if (!state || !isFinite(ordinal(state.born)) || !isFinite(ordinal(state.day)) ||
                typeof state.completed !== "number" || !isFinite(state.completed) || state.completed < 0 ||
                !state.routines || typeof state.routines !== "object" ||
                !state.scores || typeof state.scores !== "object") {
            state = {born:today, day:today, completed:0, routines:{}, scores:{}, celebrated:1};
            dirty = true;
        }
        // Extend existing saved lives without replacing their age, favorite scores or routines.
        if (!state.project || typeof state.project.index !== "number" || !projects[state.project.index] || typeof state.project.progress !== "number" ||
                !isFinite(state.project.progress) || state.project.progress % 1 !== 0 || state.project.progress < 0 || state.project.progress > projects[state.project.index].days ||
                !Array.isArray(state.project.built)) {
            state.project = {index:0, progress:0, lastWork:"", built:[]};
            dirty = true;
        }
        if (!Array.isArray(state.diary)) { state.diary = []; dirty = true; }
        if (!Array.isArray(state.discoveries)) { state.discoveries = []; dirty = true; }
        if (!state.guardians || typeof state.guardians !== "object") { state.guardians = {}; dirty = true; }
        if (typeof state.specialSeen !== "string") { state.specialSeen = ""; dirty = true; }
        if (typeof state.nextWatch !== "number" || !isFinite(state.nextWatch)) { state.nextWatch = 0; dirty = true; }
        if (state.day !== today) {
            var continuedNight = ordinal(today) - ordinal(state.day) === 1 && state.routines.night && phase(now) === "night";
            state.day = today;
            state.routines = continuedNight ? {night:true} : {};
            state.guardians = {};
            state.specialSeen = "";
            if (state.project.progress === projects[state.project.index].days && state.project.index < projects.length - 1 &&
                    ordinal(today) > ordinal(state.project.lastWork)) {
                state.project.index += 1;
                state.project.progress = 0;
            }
            dirty = true;
            save(true);
        }
        save(false);
        return Math.max(1, ordinal(today) - ordinal(state.born) + 1);
    }

    function level(age) {
        return age >= 7 ? 4 : age >= 4 ? 3 : age >= 2 ? 2 : 1;
    }

    function projectInfo(now) {
        ensure(now);
        var p = projects[state.project.index], progress = state.project.progress;
        return {id:p.id, name:p.name, days:p.days, progress:progress,
            art:progress === p.days ? p.finished : p.frame,
            nextArt:progress + 1 >= p.days ? p.finished : p.frame,
            built:state.project.built.slice(), done:progress === p.days};
    }

    function discoveryInfo(now) {
        var age = ensure(now);
        for (var i = 0; i < discoveries.length; i += 1) {
            if (age >= discoveries[i].age && state.discoveries.indexOf(discoveries[i].id) === -1) {
                return discoveries[i];
            }
        }
        return null;
    }

    function unlockedRoom(now) {
        ensure(now);
        var unlocked = discoveries.filter(function (item) { return state.discoveries.indexOf(item.id) !== -1; });
        return unlocked.length ? unlocked[Math.floor(Math.random() * unlocked.length)] : null;
    }

    function gardenKind(now) {
        var age = ensure(now);
        return age >= 5 || state.project.built.length ? "island" : age >= 2 ? "sprout" : "";
    }

    function specialLabel(now) {
        var md = app.pad(now.getMonth() + 1) + "-" + app.pad(now.getDate());
        var labels = [], holidays = {"01-01":"New Year's Day", "01-26":"Republic Day", "08-15":"Independence Day", "12-25":"Christmas"};
        if (app.settings.ghostBirthday === md) { labels.push("Birthday"); }
        if (app.settings.ghostAnniversary === md) { labels.push("Anniversary"); }
        if (holidays[md]) { labels.push(holidays[md]); }
        return labels.join(" & ");
    }

    function guardianSlot(now) {
        var hour = now.getHours();
        return hour % 6 === 0 && now.getMinutes() < 15 ? app.pad(hour) : "";
    }

    function guardianKind(now) {
        return now.getHours() === 0 || now.getHours() === 18 ? "guardian-owl" : "guardian-ghost";
    }

    function diaryEntry(now) {
        var day = app.dateKey(now), entry = state.diary.filter(function (item) { return item && item.day === day; })[0];
        if (!entry) {
            entry = {day:day, notes:[], adventures:0};
            state.diary.push(entry);
            if (state.diary.length > 180) { state.diary.shift(); }
        }
        if (!Array.isArray(entry.notes)) { entry.notes = []; }
        if (typeof entry.adventures !== "number") { entry.adventures = 0; }
        return entry;
    }

    function note(now, text) {
        var entry = diaryEntry(now);
        if (entry.notes.indexOf(text) === -1 && entry.notes.length < 16) { entry.notes.push(text); }
        dirty = true;
    }

    function sync(now, enabled) {
        if (!enabled) {
            var wasVisible = !world.hidden;
            world.hidden = true;
            clock.removeAttribute("data-ghost-phase");
            rendered = "";
            save(wasVisible || document.hidden || document.webkitHidden);
            return;
        }
        var age = ensure(now), current = phase(now), rank = level(age), weatherSeason = season(now);
        var project = projectInfo(now);
        var growth = gardenKind(now);
        var previous = project.built.filter(function (id) { return id !== project.id; }).pop();
        var token = [current, age, rank, weatherSeason, project.id, project.progress, growth, previous].join(":");
        if (token !== rendered) {
            rendered = token;
            world.setAttribute("data-phase", current);
            world.setAttribute("data-level", String(rank));
            world.setAttribute("data-season", weatherSeason);
            clock.setAttribute("data-ghost-phase", current);
            collection.hidden = rank < 2;
            projectArt.setAttribute("data-project", project.art);
            projectArt.setAttribute("data-progress", String(project.progress));
            projectStatus.textContent = project.name + " · " + project.progress + "/" + project.days;
            garden.hidden = !growth;
            garden.setAttribute("data-growth", growth);
            built.hidden = !previous;
            built.setAttribute("data-built", previous || "");
            status.textContent = "Day " + age + " · " + phaseNames[current] + " · " +
                weatherSeason.charAt(0).toUpperCase() + weatherSeason.slice(1) + " · " +
                ["Apprentice", "Tinkerer", "Clockkeeper", "Master engineer"][rank - 1];
        }
        world.hidden = false;
        save(false);
    }

    function routine(now) {
        var age = ensure(now), rank = level(age), current = phase(now), label = specialLabel(now);
        if (!state.routines[current]) { return "life-" + current; }
        if (label && state.specialSeen !== label && current !== "night") { return "life-special"; }
        var slot = guardianSlot(now);
        if (slot && !state.guardians[slot]) { return "life-guardian"; }
        if (current === "night") {
            if (!state.nextWatch) { state.nextWatch = now.getTime() + 45 * 60000; dirty = true; save(true); }
            return now.getTime() >= state.nextWatch ? "life-watch" : "";
        }
        if (rank > (state.celebrated || 1)) { return "life-milestone"; }
        if (discoveryInfo(now)) { return "life-discovery"; }
        if (!projectInfo(now).done && (!state.project.lastWork || ordinal(app.dateKey(now)) > ordinal(state.project.lastWork))) {
            return "life-project";
        }
        if (age >= 2 && !state.routines.garden) { return "life-garden"; }
        return "";
    }

    function record(name, tapped) {
        if (name === "drift" || name === "life-rest" || name === "celebrate") { return; }
        var now = new Date(), age = ensure(now), current = phase(now);
        var project, discovery, label, slot, entry, count;
        if (name === "life-milestone") {
            state.celebrated = level(age);
            note(now, "Reached a new engineer rank and earned a keepsake.");
        } else if (name === "life-project") {
            project = projectInfo(now);
            if (!project.done && (!state.project.lastWork || ordinal(app.dateKey(now)) > ordinal(state.project.lastWork))) {
                state.project.progress += 1;
                state.project.lastWork = app.dateKey(now);
                if (state.project.progress === project.days) {
                    if (state.project.built.indexOf(project.id) === -1) { state.project.built.push(project.id); }
                    note(now, "Finished building the " + project.name.toLowerCase() + "!");
                } else { note(now, "Worked on the " + project.name.toLowerCase() + " (" + state.project.progress + "/" + project.days + ")."); }
            }
        } else if (name === "life-discovery") {
            discovery = discoveryInfo(now);
            if (discovery) {
                state.discoveries.push(discovery.id);
                note(now, "Discovered the " + discovery.name.toLowerCase() + ".");
            }
        } else if (name === "life-special") {
            label = specialLabel(now);
            if (label) { state.specialSeen = label; note(now, "Celebrated " + label + " with a special surprise."); }
        } else if (name === "life-guardian") {
            slot = app.pad(now.getHours());
            state.guardians[slot] = true;
            note(now, "A guardian of time visited at " + slot + ":00.");
        } else if (name === "life-watch") {
            state.nextWatch = now.getTime() + 2 * 3600000;
            note(now, "Woke for the night watch and explored the stars.");
        } else if (name === "life-garden") {
            state.routines.garden = true;
            note(now, "Cared for the little workshop garden.");
        } else if (name.indexOf("life-") === 0) {
            var routineName = name.slice(5);
            if (Object.prototype.hasOwnProperty.call(phaseNames, routineName) && current === routineName) {
                state.routines[routineName] = true;
                if (routineName === "night") { state.nextWatch = now.getTime() + 45 * 60000; }
                note(now, {morning:"Woke up and had breakfast.", day:"Serviced the clock and its digits.",
                    evening:"Checked the gears and closed the workshop.", night:"Settled into the sleeping pod."}[routineName]);
            }
        } else {
            state.completed += 1;
            count = Object.prototype.hasOwnProperty.call(state.scores, name) && typeof state.scores[name] === "number" ? state.scores[name] : 0;
            state.scores[name] = count + (tapped ? 3 : 1);
            entry = diaryEntry(now);
            entry.adventures += 1;
            if (entry.adventures <= 3) { note(now, "Adventure: " + name.replace(/-/g, " ") + "."); }
            dirty = true;
            save(false);
            return;
        }
        dirty = true;
        save(true);
        if (!world.hidden) { sync(now, true); }
    }

    function favorite() {
        if (!state || state.completed < 10) { return ""; }
        var best = "", score = 2;
        Object.keys(state.scores).forEach(function (name) {
            var count = state.scores[name];
            if (typeof count === "number" && count > score) { score = count; best = name; }
        });
        return best;
    }

    function refreshJournal() {
        var summary = app.el("ghost-life-summary"), journal = app.el("ghost-journal");
        if (!summary || !journal) { return; }
        if (!state) {
            summary.textContent = "Open the clock to begin your ghost's story.";
            journal.textContent = "No memories yet.";
            return;
        }
        var now = new Date(), age = ensure(now), p = projectInfo(now);
        summary.textContent = "Day " + age + " · " + state.completed + " adventures · " +
            p.name + " " + p.progress + "/" + p.days + " · " + p.built.length + " projects built · " + state.discoveries.length + " hidden rooms discovered.";
        var lines = state.diary.slice().reverse().map(function (entry) {
            return entry.day + "\n" + (Array.isArray(entry.notes) ? entry.notes : []).map(function (text) { return "• " + text; }).join("\n") +
                (entry.adventures ? "\n" + entry.adventures + " adventures completed." : "");
        });
        journal.textContent = lines.length ? lines.join("\n\n") : "No memories yet.";
    }

    app.ghostLife = {phase:phase, sync:sync, routine:routine, record:record, favorite:favorite,
        projectInfo:projectInfo, discoveryInfo:discoveryInfo, unlockedRoom:unlockedRoom, specialLabel:specialLabel, guardianKind:guardianKind,
        season:season, gardenKind:gardenKind, refreshJournal:refreshJournal};
    window.addEventListener("pagehide", function () { save(true); }, false);
}(window.Dashboard));
