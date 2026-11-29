(function (app) {
    "use strict";
    var names = ["January", "February", "March", "April", "May", "June",
        "July", "August", "September", "October", "November", "December"];
    var heading = document.getElementById("month");
    var days = document.getElementById("days");
    var year, month, previousDay, selected, editing, interactive;
    var key = "standby.events.v1";
    var events = app.read(key, []);
    if (!Array.isArray(events)) { events = []; }
    var form, fields, eventStatus, selectedLabel, dayList, upcomingList, todayList, todayGroup;
    var reminders = [];
    var firedKey = "standby.calendar-notices.v3";
    var fired = app.read(firedKey, {});
    var ready = 0;
    var dirty = true;
    var indexed = {};
    var smartText = "", smartMinute;
    var dayLabels = [];

    function prepare() {
        indexed = {};
        reminders = [];
        events.sort(function (a, b) {
            return (a.date + a.time).localeCompare(b.date + b.time);
        });
        events.forEach(function (event) {
            if (app.localDate(event.date, event.time)) {
                if (!indexed[event.date]) { indexed[event.date] = []; }
                indexed[event.date].push(event);
                if (event.time && /^(0|5|15|60)$/.test(event.reminder)) {
                    reminders.push({stamp: +app.localDate(event.date, event.time) - Number(event.reminder) * 60000,
                        id: event.id, title: event.title});
                }
            }
        });
        smartMinute = null;
        reminders.sort(function (a, b) { return a.stamp - b.stamp; });
        ready = 0;
        dirty = true;
    }
    function caption(event) {
        return event.title + (event.time ? " · " + event.time : " · All day") +
            (event.category ? " · " + event.category : "");
    }
    function addRow(list, content) {
        var row = document.createElement("li");
        row.textContent = content;
        list.appendChild(row);
        return row;
    }
    function clearEdit() {
        editing = null;
        if (!form) { return; }
        form.reset();
        fields.date.value = selected || app.dateKey(new Date());
        app.el("save-event").textContent = "Add event";
        app.el("cancel-event").hidden = true;
    }
    function setDate(date) {
        selected = date;
        dayLabels.forEach(function (label) {
            label.setAttribute("aria-pressed", label.getAttribute("data-date") === selected ? "true" : "false");
        });
        clearEdit();

    }
    function details() {
        if (!form || !selected) { return; }
        var now = new Date();
        var today = app.dateKey(now);
        var time = app.pad(now.getHours()) + ":" + app.pad(now.getMinutes());
        var count = 0;
        selectedLabel.textContent = selected === today ? "Today’s events" : selected + " events";
        dayList.textContent = upcomingList.textContent = todayList.textContent = "";
        todayGroup.hidden = selected === today;
        if (selected !== today) {
            (indexed[today] || []).forEach(function (event) { addRow(todayList, caption(event)); });
            if (!todayList.firstChild) { addRow(todayList, "No events"); }
        }
        (indexed[selected] || []).forEach(function (event) {
            var row = addRow(dayList, caption(event) + (event.notes ? " — " + event.notes : ""));
            ["Edit", "Delete"].forEach(function (action) {
                var button = document.createElement("button");
                button.type = "button";
                button.textContent = action;
                button.setAttribute("data-action", action);
                button.setAttribute("data-id", event.id);
                row.appendChild(button);
            });
        });
        if (!dayList.firstChild) { addRow(dayList, "No events"); }
        events.forEach(function (event) {
            if ((event.date > today || (event.date === today && (!event.time || event.time >= time))) && count < 12) {
                addRow(upcomingList, event.date + " · " + caption(event));
                count += 1;
            }
        });
        if (!count) { addRow(upcomingList, "No upcoming events"); }
    }
    function act(e) {
        var action = e.target.getAttribute("data-action");
        var id = e.target.getAttribute("data-id");
        if (!action) { return; }
        events.some(function (item, i) {
            if (item.id !== id) { return false; }
            if (action === "Delete") {
                if (window.confirm("Delete this event?")) {
                    events.splice(i, 1);
                    save();
                    clearEdit();
                }
            } else {
                editing = id;
                ["title", "date", "time", "category", "color", "notes", "reminder"].forEach(function (name) {
                    fields[name].value = item[name] || "";
                });
                app.el("save-event").textContent = "Save changes";
                app.el("cancel-event").hidden = false;
                fields.title.focus();
            }
            return true;
        });
    }
    function save() {
        eventStatus.textContent = app.store(key, events) ? "Events saved." : "Events saved for this session.";
        prepare();
        render(new Date());
        details();
        if (app.refresh) { app.refresh(); }
    }
    function submit(e) {
        var date = fields.date.value;
        var time = fields.time.value;
        var title = fields.title.value.trim();
        var reminder = fields.reminder.value;
        e.preventDefault();
        if (!title || !app.localDate(date, time) || (reminder && !time)) {
            eventStatus.textContent = "Enter a title and valid date. A reminder requires a time.";
            return;
        }
        var event = {id: editing || String(Date.now()) + "-" + Math.random().toString(36).slice(2),
            date: date, time: time, title: title.slice(0, 80), reminder: reminder,
            category: fields.category.value.slice(0, 24), color: fields.color.value, notes: fields.notes.value.slice(0, 400)};
        if (editing) { events = events.filter(function (item) { return item.id !== editing; }); }
        events.push(event);
        selected = date;
        year = +date.slice(0, 4);
        month = +date.slice(5, 7) - 1;
        save();
        clearEdit();
    }
    app.smartEvents = function (day, now) {
        var next, time;
        var minute = Math.floor(now.getTime() / 60000);
        if (smartMinute !== minute) {
            smartMinute = minute;
            time = app.pad(now.getHours()) + ":" + app.pad(now.getMinutes());
            events.some(function (event) {
                if (event.date > day || (event.date === day && (!event.time || event.time >= time))) {
                    next = event;
                    return true;
                }
                return false;
            });
            smartText = next ? (next.date === day ? "Today · " : next.date + " · ") + caption(next) : "No upcoming events";
        }
        return smartText;
    };
    app.reminderDeadline = function (stamp) {
        var item, token, latest, changed = false;
        while (ready < reminders.length && reminders[ready].stamp <= stamp) {
            item = reminders[ready++];
            token = "event-" + item.id + "-" + item.stamp;
            if (stamp - item.stamp <= 90000 && !fired[token]) {
                fired[token] = stamp;
                changed = true;
                latest = latest ? latest + " ? " + item.title : item.title;
            }
        }
        if (changed) {
            Object.keys(fired).forEach(function (id) {
                if (stamp - fired[id] > 86400000) { delete fired[id]; }
            });
            app.store(firedKey, fired);
            app.showReminder(latest);
        }
        return ready < reminders.length ? reminders[ready].stamp : Infinity;
    };
    app.events = function () { return events; };
    app.validEvents = function (items) {
        if (!Array.isArray(items) || items.length > 5000) { return false; }
        var seen = {};
        return items.every(function (item) {
            if (!item || typeof item.id !== "string" || !item.id || seen["id:" + item.id] ||
                typeof item.title !== "string" || !item.title.trim() || item.title.length > 80 ||
                typeof item.date !== "string" || typeof item.time !== "string" ||
                !app.localDate(item.date, item.time) || typeof item.category !== "string" ||
                typeof item.notes !== "string" || item.category.length > 24 || item.notes.length > 400 ||
                ["skyblue","orange","lightgreen","pink"].indexOf(item.color) === -1 ||
                ["","0","5","15","60"].indexOf(item.reminder) === -1 ||
                (item.reminder && !item.time)) { return false; }
            seen["id:" + item.id] = true;
            return true;
        });
    };
    app.replaceEvents = function (items) {
        events = items;
        prepare();
        return app.store(key, events);
    };
    app.initCalendar = function () {
        if (form) { return; }
        app.el("calendar-detail").innerHTML = app.el("calendar-template").textContent;
        form = app.el("event-form");
        fields = form.elements;
        eventStatus = app.el("event-status");
        selectedLabel = app.el("selected-day");
        dayList = app.el("day-events");
        upcomingList = app.el("upcoming-events");
        todayList = app.el("today-events");
        todayGroup = app.el("today-events-group");
        dayList.onclick = act;
        form.onsubmit = submit;
        app.el("cancel-event").onclick = clearEdit;
        app.el("previous").onclick = function () { move(-1); };
        app.el("next").onclick = function () { move(1); };
        app.el("current").onclick = current;
        clearEdit();
    };
    prepare();
    function render(now) {
        interactive = app.view() === "calendar";
        var shownYear = interactive ? year : now.getFullYear();
        var shownMonth = interactive ? month : now.getMonth();
        var first = new Date(shownYear, shownMonth, 1).getDay();
        var last = new Date(shownYear, shownMonth + 1, 0).getDate();
        var today = now.getFullYear() === shownYear && now.getMonth() === shownMonth ? now.getDate() : 0;
        var fragment = document.createDocumentFragment();
        var row, cell, label, index, day, date, marked;
        dayLabels = [];
        app.write(heading, names[shownMonth] + " " + shownYear);
        dirty = false;
        for (index = 0; index < 42; index += 1) {
            if (index % 7 === 0) {
                row = document.createElement("tr");
                fragment.appendChild(row);
            }
            cell = document.createElement("td");
            day = index - first + 1;
            if (day > 0 && day <= last) {
                label = document.createElement(interactive ? "button" : "span");
                if (interactive) { label.type = "button"; }
                date = app.dateKey(new Date(shownYear, shownMonth, day));
                label.setAttribute("data-date", date);
                marked = indexed[date];
                label.setAttribute("aria-label", date + (marked ? ", " + marked.length + " events" : ""));
                if (marked) {
                    label.className = "has-event";
                    
                }
                if (interactive) {
                    label.setAttribute("aria-pressed", date === selected ? "true" : "false");
                    dayLabels.push(label);
                }
                label.textContent = day;
                if (day === today) { label.setAttribute("aria-current", "date"); }
                cell.appendChild(label);
            }
            row.appendChild(cell);
        }
        days.textContent = "";
        days.appendChild(fragment);
    }
    function current() {
        var now = new Date();
        year = now.getFullYear();
        month = now.getMonth();
        setDate(app.dateKey(now));
        render(now);
        details();
    }
    function move(offset) {
        var target = new Date(year, month + offset, 1);
        year = target.getFullYear();
        month = target.getMonth();
        setDate(app.dateKey(target));
        render(new Date());
        details();
    }
    days.onclick = function (event) {
        var date = event.target.getAttribute("data-date");
        if (date) {
            setDate(date);
            details();
        }
    };
    app.months = names;
    app.calendar = function (now, dayKey) {
        if (year === undefined) {
            year = now.getFullYear();
            month = now.getMonth();
            setDate(dayKey);
        }
        if (dirty || dayKey !== previousDay || interactive !== (app.view() === "calendar")) {
            var dayChanged = dayKey !== previousDay;
            if (dayChanged && selected === previousDay && !editing) {
                year = now.getFullYear();
                month = now.getMonth();
                setDate(dayKey);
            }
            previousDay = dayKey;
            render(now);
            if (interactive) { details(); }
        }
    };
}(window.Dashboard = window.Dashboard || {}));
