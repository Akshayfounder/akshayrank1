/* Akshay Rank 1 — renders the index from content.json.
   Every page has a [data-index] list, a [data-search] input and a [data-status] line.
   content.json is the only thing that needs editing when new material is made. */

(function () {
  "use strict";

  var TYPES = {
    drill: "Drill",
    app: "Study app",
    pyq: "Paper",
    notes: "Notes",
    booklet: "Booklet",
    pib: "PIB pack",
    digest: "Digest",
    interview: "Interview"
  };

  var PAGE_TYPES = {
    today: null,
    practice: ["drill", "app", "pyq"],
    notes: ["notes", "booklet", "pib", "digest"],
    papers: ["pyq"],
    interview: ["interview"]
  };

  var TODAY_LIMIT = 14;

  var listEl = document.querySelector("[data-index]");
  var searchEl = document.querySelector("[data-search]");
  var statusEl = document.querySelector("[data-status]");
  var updatedEl = document.querySelector("[data-updated]");
  var page = (document.body.getAttribute("data-page") || "today").toLowerCase();

  var items = [];
  var loaded = false;

  function monthName(iso) {
    var d = new Date(iso + "T12:00:00");
    if (isNaN(d.getTime())) return iso;
    return d.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
  }

  function normalise(s) {
    return (s || "").toLowerCase();
  }

  function haystack(item) {
    return normalise(
      [item.title, item.subject, TYPES[item.type] || item.type, item.summary, item.label, item.date].join(" ")
    );
  }

  function typeLabel(item) {
    return TYPES[item.type] || "Item";
  }

  function buildItem(item) {
    var li = document.createElement("li");
    li.className = "item";

    var top = document.createElement("div");
    top.className = "item-top";

    var tag = document.createElement("span");
    tag.className = "tag";
    tag.textContent = typeLabel(item);
    top.appendChild(tag);

    var time = document.createElement("time");
    time.dateTime = item.date;
    time.textContent = monthName(item.date);
    top.appendChild(time);

    li.appendChild(top);

    var h3 = document.createElement("h3");
    if (item.url) {
      var link = document.createElement("a");
      link.href = item.url;
      link.textContent = item.title;
      if (/^https?:/i.test(item.url)) {
        link.target = "_blank";
        link.rel = "noopener";
      }
      h3.appendChild(link);
    } else {
      var plain = document.createElement("span");
      plain.className = "plain";
      plain.textContent = item.title;
      h3.appendChild(plain);
    }
    li.appendChild(h3);

    if (item.summary) {
      var p = document.createElement("p");
      p.textContent = item.summary;
      li.appendChild(p);
    }

    var meta = document.createElement("p");
    meta.className = "meta";
    if (item.subject) {
      var subj = document.createElement("span");
      subj.textContent = item.subject;
      meta.appendChild(subj);
    }
    if (item.label) {
      var lab = document.createElement("span");
      lab.textContent = item.label;
      meta.appendChild(lab);
    }
    if (item.private) {
      var lock = document.createElement("span");
      lock.className = "lock";
      lock.textContent = "Private library";
      meta.appendChild(lock);
    }
    if (meta.childNodes.length) li.appendChild(meta);

    return li;
  }

  function sortByDate(list) {
    return list.slice().sort(function (a, b) {
      if (a.date === b.date) return a.title.localeCompare(b.title);
      return a.date < b.date ? 1 : -1;
    });
  }

  function render(itemsToShow, note) {
    if (!listEl) return;
    listEl.textContent = "";
    itemsToShow.forEach(function (item) {
      listEl.appendChild(buildItem(item));
    });
    if (statusEl) {
      if (note) {
        statusEl.textContent = note;
      } else if (!itemsToShow.length) {
        statusEl.textContent = "Nothing listed here yet.";
      } else {
        statusEl.textContent = itemsToShow.length + (itemsToShow.length === 1 ? " item" : " items");
      }
    }
  }

  function pageItems() {
    var allowed = PAGE_TYPES[page];
    var list = allowed ? items.filter(function (i) { return allowed.indexOf(i.type) !== -1; }) : items.slice();
    list = sortByDate(list);
    if (page === "today") list = list.slice(0, TODAY_LIMIT);
    return list;
  }

  function show() {
    if (!loaded) return;
    var q = searchEl ? searchEl.value.trim() : "";
    if (q) {
      var needle = normalise(q);
      var hits = sortByDate(items.filter(function (i) { return haystack(i).indexOf(needle) !== -1; }));
      render(hits, hits.length
        ? hits.length + (hits.length === 1 ? " match" : " matches") + " for \u201c" + q + "\u201d across the whole desk"
        : "No match for \u201c" + q + "\u201d. Try a subject, a paper year, or a word like booklet.");
      return;
    }
    render(pageItems());
  }

  if (searchEl) {
    var initial = null;
    try {
      initial = new URLSearchParams(window.location.search).get("q");
    } catch (e) { initial = null; }
    if (initial) searchEl.value = initial;

    searchEl.addEventListener("input", function () {
      show();
      try {
        var u = new URL(window.location.href);
        if (searchEl.value.trim()) u.searchParams.set("q", searchEl.value.trim());
        else u.searchParams.delete("q");
        window.history.replaceState({}, "", u);
      } catch (e) { /* older browsers: search still works, URL just does not update */ }
    });
    searchEl.addEventListener("search", show);
  }

  if (!listEl) return;

  fetch("content.json", { cache: "no-store" })
    .then(function (r) {
      if (!r.ok) throw new Error("content.json " + r.status);
      return r.json();
    })
    .then(function (data) {
      items = (data.items || []).filter(function (i) { return i && i.title; });
      loaded = true;
      if (updatedEl && data.updated) {
        var d = new Date(data.updated);
        if (!isNaN(d.getTime())) {
          updatedEl.textContent = "Index updated " + d.toLocaleDateString("en-GB", {
            day: "numeric", month: "long", year: "numeric"
          }) + ", " + d.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" }) + " IST";
        }
      }
      show();
    })
    .catch(function () {
      if (statusEl) statusEl.textContent = "The index could not load. Reload the page.";
    });
})();
