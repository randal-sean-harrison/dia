/* Día — main.js
   Front-end only. Any saved data lives in localStorage via Dia.store. */

var Dia = Dia || {};

/* ---------- Settings ---------- */

// Day list: order, label, and the Font Awesome icon shown left of the day name.
Dia.days = [
   { key: 'monday',    label: 'Monday',    icon: 'fa-dumbbell',       iconLabel: 'Arm day' },
   { key: 'tuesday',   label: 'Tuesday',   icon: 'fa-dumbbell',       iconLabel: 'Leg day' },
   { key: 'wednesday', label: 'Wednesday', icon: 'fa-bed',            iconLabel: 'Rest day' },
   { key: 'thursday',  label: 'Thursday',  icon: 'fa-dumbbell',       iconLabel: 'Leg day' },
   { key: 'friday',    label: 'Friday',    icon: 'fa-dumbbell',       iconLabel: 'Arm day' },
   { key: 'saturday',  label: 'Saturday',  icon: 'fa-bed',            iconLabel: 'Rest day' },
   { key: 'sunday',    label: 'Sunday',    icon: 'fa-bed',            iconLabel: 'Rest day' }
];

Dia.meals = [
   { key: 'breakfast', label: 'Breakfast' },
   { key: 'lunch',     label: 'Lunch' },
   { key: 'dinner',    label: 'Dinner' },
   { key: 'snacks',    label: 'Snacks' }
];

/* ---------- localStorage helper ---------- */

Dia.store = {
   prefix: 'dia.',
   get: function (key, fallback) {
      try {
         var raw = localStorage.getItem(this.prefix + key);
         return raw === null ? fallback : JSON.parse(raw);
      } catch (e) {
         return fallback;
      }
   },
   set: function (key, value) {
      try {
         localStorage.setItem(this.prefix + key, JSON.stringify(value));
      } catch (e) { /* storage unavailable (private mode, etc.) */ }
   }
};

/* ---------- Helpers ---------- */

// Monday-first index of today (0 = Monday … 6 = Sunday)
Dia.todayKey = function () {
   return Dia.days[(new Date().getDay() + 6) % 7].key;
};

/* ---------- Menus page ---------- */

// <i> element for a day's Font Awesome icon
// Splits: each day is a weights, cardio or rest day. The icons above are the defaults;
// "Set my splits" saves your own choices in dia.daySplits, e.g. { monday: 'weights', … }
Dia.splitTypes = [
   { key: 'weights', icon: 'fa-dumbbell',       label: 'Weights day' },
   { key: 'cardio',  icon: 'fa-person-running', label: 'Cardio day' },
   { key: 'rest',    icon: 'fa-bed',            label: 'Rest day' }
];

Dia.daySplit = function (day) {
   var saved = Dia.store.get('daySplits', {})[day.key];
   var split = null;
   $.each(Dia.splitTypes, function (i, t) {
      if (saved ? t.key === saved : t.icon === day.icon) { split = t; }
   });
   return split || { icon: day.icon, label: day.iconLabel };
};

Dia.dayIcon = function (day) {
   var split = Dia.daySplit(day);
   return $('<i class="fa-solid"></i>')
      .addClass(split.icon)
      .attr({ role: 'img', 'aria-label': split.label, title: split.label });
};

Dia.buildDaysAccordion = function ($accordion) {
   var today = Dia.todayKey();
   $accordion.empty();

   $.each(Dia.days, function (i, day) {
      var isOpen = day.key === today;
      var headId = 'head-' + day.key;
      var bodyId = 'body-' + day.key;

      var $links = $('<div class="list-group list-group-flush"></div>');
      $.each(Dia.meals, function (j, meal) {
         $('<a class="list-group-item list-group-item-action d-flex justify-content-between align-items-center"></a>')
            .attr('href', Dia.mealPage(day, meal))
            .append($('<span></span>').text(meal.label))
            .append('<span class="meal-chevron" aria-hidden="true"><i class="fa-solid fa-chevron-right"></i></span>')
            .appendTo($links);
      });

      var $item = $('<div class="accordion-item"></div>');

      $('<h2 class="accordion-header"></h2>').attr('id', headId).append(
         $('<button class="accordion-button" type="button" data-bs-toggle="collapse"></button>')
            .toggleClass('collapsed', !isOpen)
            .attr({ 'data-bs-target': '#' + bodyId, 'aria-expanded': isOpen, 'aria-controls': bodyId })
            .append(Dia.dayIcon(day).addClass('day-icon me-3'))
            .append($('<span class="day-label"></span>').text(day.label))
            .append(isOpen ? '<span class="badge rounded-pill text-bg-light ms-2">Today</span>' : '')
      ).appendTo($item);

      $('<div class="accordion-collapse collapse" data-bs-parent="#days-accordion"></div>')
         .toggleClass('show', isOpen)
         .attr({ id: bodyId, 'aria-labelledby': headId })
         .append($('<div class="accordion-body p-0"></div>').append($links))
         .appendTo($item);

      $accordion.append($item);
   });
};

// "Set my splits" dialog: Monday–Sunday, each with barbell / runner / bed to pick from
Dia.buildSplitsForm = function () {
   var $rows = $('#splits-list').empty();
   $.each(Dia.days, function (i, day) {
      var current = Dia.daySplit(day).key;
      var $group = $('<div class="btn-group split-choices" role="radiogroup"></div>')
         .attr('aria-label', day.label);
      $.each(Dia.splitTypes, function (j, t) {
         var id = 'split-' + day.key + '-' + t.key;
         $('<input type="radio" class="btn-check" autocomplete="off">')
            .attr({ id: id, name: 'split-' + day.key, value: t.key })
            .prop('checked', t.key === current)
            .appendTo($group);
         $('<label class="btn split-choice"></label>')
            .attr({ for: id, title: t.label })
            .append($('<i class="fa-solid" aria-hidden="true"></i>').addClass(t.icon))
            .append($('<span class="visually-hidden"></span>').text(t.label))
            .appendTo($group);
      });
      $('<li class="split-row d-flex align-items-center"></li>')
         .append($group)
         .append($('<span class="split-day ms-auto"></span>').text(day.label))
         .appendTo($rows);
   });
};

$(document).on('show.bs.modal', '#splits-modal', Dia.buildSplitsForm);

$(document).on('click', '#splits-save', function () {
   var splits = {};
   $.each(Dia.days, function (i, day) {
      var picked = $('input[name="split-' + day.key + '"]:checked').val();
      if (picked) { splits[day.key] = picked; }
   });
   Dia.store.set('daySplits', splits);
   Dia.buildDaysAccordion($('#days-accordion'));
   bootstrap.Modal.getOrCreateInstance(document.getElementById('splits-modal')).hide();
});

/* ---------- Day-meal pages (monday-breakfast.html … sunday-snacks.html) ---------- */

Dia.mealPage = function (day, meal) {
   return day.key + '-' + meal.key + '.html';
};

// Every day-meal page name, e.g. ['monday-breakfast.html', …]
Dia.allMealPages = function () {
   var pages = [];
   $.each(Dia.days, function (i, day) {
      $.each(Dia.meals, function (j, meal) {
         pages.push(Dia.mealPage(day, meal));
      });
   });
   return pages;
};

/* ---------- Shopping page ---------- */

// Font Awesome icon for each store section; anything else gets the basket.
Dia.sectionIcons = {
   'Produce': 'fa-carrot',
   'Bakery':  'fa-bread-slice',
   'Meat':    'fa-drumstick-bite',
   'Dairy':   'fa-cheese',
   'Frozen':  'fa-snowflake',
   'Pantry':  'fa-jar'
};

// Checked-off items are saved in localStorage as a list of ids: dia.groceryChecked
Dia.groceryChecked = function () {
   return Dia.store.get('groceryChecked', []);
};

Dia.setGroceryChecked = function (id, checked) {
   var ids = Dia.groceryChecked().filter(function (x) { return x !== id; });
   if (checked) {
      ids.push(id);
   }
   Dia.store.set('groceryChecked', ids);
};

// The "Reset list" button is always there; it's greyed out until something is checked
Dia.updateClearChecked = function () {
   $('#grocery-clear').prop('disabled', $('.grocery-check:checked').length === 0);
};

// One handler for all checkboxes, including ones added later
$(document).on('change', '.grocery-check', function () {
   var $box = $(this);
   Dia.setGroceryChecked($box.data('id'), $box.prop('checked'));
   $box.closest('.grocery-item').toggleClass('is-checked', $box.prop('checked'));
   Dia.updateClearChecked();
});

// Reset list: untick everything after shopping (with the same 30-second Undo)
$(document).on('click', '#grocery-clear', function () {
   var checked = Dia.groceryChecked();
   if (!checked.length) { return; }

   Dia.store.set('groceryChecked', []);
   $('.grocery-check').prop('checked', false);
   $('.grocery-item').removeClass('is-checked');
   Dia.updateClearChecked();

   Dia.lastDeleted = { resetChecked: checked };
   $('#grocery-toast-text').text('List reset.');
   bootstrap.Toast.getOrCreateInstance(document.getElementById('grocery-toast')).show();
});

// Items from data/groceries.json (loaded once)
Dia.groceryBase = [];

// Items added in the app are saved in localStorage: dia.groceryAdded
// (a front-end app can't write back to the JSON file)
Dia.addedGroceries = function () {
   return Dia.store.get('groceryAdded', []);
};

Dia.buildGroceryList = function ($list) {
   $.getJSON('data/groceries.json')
      .done(function (items) {
         Dia.groceryBase = items;
         Dia.pruneGroceryChanges();
         Dia.renderGroceries($list);
      })
      .fail(function () {
         $list.html('<div class="alert alert-warning">Couldn’t load the grocery list. ' +
            'Open the app through the web server (e.g. http://localhost/dia/), not as a file.</div>');
      });
};

// Items deleted from data/groceries.json are hidden by id: dia.groceryHidden
Dia.hiddenGroceries = function () {
   return Dia.store.get('groceryHidden', []);
};

// The list as it should be saved: JSON items (minus deleted ones), then added ones
Dia.groceries = function () {
   var hidden = Dia.hiddenGroceries();
   return Dia.groceryBase.filter(function (item) {
      return hidden.indexOf(item.id) === -1;
   }).concat(Dia.addedGroceries());
};

/* ---------- Shopping export: email the updated groceries.json ---------- */

// Same idea as Restaurants: added and deleted items live only in this browser until
// they're exported and published. Ticked boxes aren't changes to the list, so they don't count.
Dia.groceryFields = ['id', 'name', 'type', 'calories', 'serving'];

// Drop saved changes that data/groceries.json already has (i.e. after an export was published)
Dia.pruneGroceryChanges = function () {
   var baseIds = $.map(Dia.groceryBase, function (item) { return item.id; });
   Dia.store.set('groceryAdded', $.grep(Dia.addedGroceries(), function (item) { return baseIds.indexOf(item.id) === -1; }));
   Dia.store.set('groceryHidden', $.grep(Dia.hiddenGroceries(), function (id) { return baseIds.indexOf(id) !== -1; }));
};

// One item as it's saved: same field order as the file
Dia.cleanGrocery = function (item) {
   var out = {};
   $.each(Dia.groceryFields, function (i, k) {
      if (item[k] !== undefined && item[k] !== '') { out[k] = item[k]; }
   });
   return out;
};

// What changed since the last export (or since the file, if nothing was exported yet), by name
Dia.groceryChanges = function () {
   var base = $.map(Dia.groceryBase, Dia.cleanGrocery);
   return Dia.diffLists(Dia.exportReference('groceriesExported', base), $.map(Dia.groceries(), Dia.cleanGrocery));
};

Dia.groceriesJSON = function () {
   return JSON.stringify($.map(Dia.groceries(), Dia.cleanGrocery), null, 3) + '\n';
};

$(document).on('click', '#grocery-export', function () {
   Dia.showExport({
      what: 'item',
      file: 'groceries.json',
      page: 'Shopping',
      changes: Dia.groceryChanges(),
      json: Dia.groceriesJSON(),
      cleared: function () {
         Dia.markExported('groceriesExported', $.map(Dia.groceryBase, Dia.cleanGrocery), $.map(Dia.groceries(), Dia.cleanGrocery));
         Dia.renderGroceries($('#grocery-list'));
      }
   });
});

Dia.renderGroceries = function ($list) {
   var items = Dia.groceries();
   Dia.updateExportButton($('#grocery-export'), Dia.exportCount(Dia.groceryChanges()));
   $list.empty();

   if (!items.length) {
      $list.append('<p class="text-body-secondary">Your shopping list is empty.</p>');
      return;
   }

   // Group by type (store section)
   var sections = {};
   $.each(items, function (i, item) {
      var type = item.type || 'Other';
      (sections[type] = sections[type] || []).push(item);
   });

   // Sections A–Z, items A–Z within each section
   $.each(Object.keys(sections).sort(), function (i, type) {
      var icon = Dia.sectionIcons[type] || 'fa-basket-shopping';
      var sectionItems = sections[type].sort(function (a, b) {
         return a.name.localeCompare(b.name);
      });

      var $section = $('<section class="grocery-section mb-4"></section>');

      $('<h3 class="grocery-section-title"></h3>')
         .append($('<i class="fa-solid me-2" aria-hidden="true"></i>').addClass(icon))
         .append(document.createTextNode(type))
         .append($('<span class="badge rounded-pill grocery-count ms-2"></span>').text(sectionItems.length))
         .appendTo($section);

      var $ul = $('<ul class="list-group grocery-items"></ul>');

      $.each(sectionItems, function (j, item) {
         var $text = $('<div class="me-3"></div>')
            .append($('<div class="grocery-name"></div>').text(item.name));
         if (item.serving) {
            $text.append($('<div class="grocery-serving"></div>').text(item.serving));
         }

         var isChecked = Dia.groceryChecked().indexOf(item.id) !== -1;
         var inputId = 'grocery-' + item.id;

         var $checkbox = $('<input class="form-check-input grocery-check me-3" type="checkbox">')
            .attr({ id: inputId, 'data-id': item.id })
            .prop('checked', isChecked);

         // The whole row is a <label>, so tapping anywhere on it toggles the checkbox
         var $label = $('<label class="grocery-label d-flex align-items-center flex-grow-1"></label>')
            .attr('for', inputId)
            .append($checkbox)
            .append($text);

         var $li = $('<li class="list-group-item grocery-item d-flex justify-content-between align-items-center"></li>')
            .toggleClass('is-checked', isChecked)
            .append($label);

         if (typeof item.calories === 'number') {
            $li.append($('<span class="grocery-calories"></span>').text(item.calories + ' cal'));
         }

         $li.append($('<button type="button" class="btn grocery-delete"><i class="fa-solid fa-trash-can" aria-hidden="true"></i></button>')
            .attr({ 'data-id': item.id, 'aria-label': 'Delete ' + item.name, title: 'Delete' }));

         $ul.append($li);
      });

      $section.append($ul).appendTo($list);
   });

   Dia.updateClearChecked();
};

// Turn a name into a unique id, e.g. "Greek Yogurt" -> "greek-yogurt" (or "greek-yogurt-2")
Dia.groceryId = function (name) {
   var base = name.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'item';
   var taken = Dia.groceryBase.concat(Dia.addedGroceries()).map(function (item) { return item.id; });
   var id = base;
   var n = 2;
   while (taken.indexOf(id) !== -1) {
      id = base + '-' + n++;
   }
   return id;
};

// Add-item form (in the modal on shopping.html)
$(document).on('submit', '#grocery-add-form', function (e) {
   e.preventDefault();
   var form = this;
   var $form = $(form);

   if (!form.checkValidity()) {
      $form.addClass('was-validated');
      return;
   }

   var name = $.trim($('#grocery-name').val());
   var type = $.trim($('#grocery-type').val());
   // Capitalize the section so "produce" and "Produce" land together
   type = type.charAt(0).toUpperCase() + type.slice(1);

   var item = { id: Dia.groceryId(name), name: name, type: type };

   var calories = $('#grocery-calories').val();
   if (calories !== '') {
      item.calories = parseInt(calories, 10);
   }
   var serving = $.trim($('#grocery-serving').val());
   if (serving) {
      item.serving = serving;
   }

   var added = Dia.addedGroceries();
   added.push(item);
   Dia.store.set('groceryAdded', added);

   Dia.renderGroceries($('#grocery-list'));

   form.reset();
   $form.removeClass('was-validated');
   bootstrap.Modal.getOrCreateInstance(document.getElementById('grocery-add-modal')).hide();

   // Briefly highlight the new item
   var $new = $('#grocery-' + item.id).closest('.grocery-item').addClass('just-added');
   if ($new.length) {
      $new[0].scrollIntoView({ behavior: 'smooth', block: 'center' });
      setTimeout(function () { $new.removeClass('just-added'); }, 1800);
   }
});

// Delete an item (trash button on each row), with an Undo toast
Dia.lastDeleted = null;

$(document).on('click', '.grocery-delete', function () {
   var id = $(this).data('id');
   var added = Dia.addedGroceries();
   var index = -1;
   $.each(added, function (i, item) { if (item.id === id) { index = i; } });

   var item;
   if (index !== -1) {
      // Added in the app: remove it from localStorage
      item = added.splice(index, 1)[0];
      Dia.store.set('groceryAdded', added);
   } else {
      // From data/groceries.json: hide it (the file itself can't be changed)
      item = $.grep(Dia.groceryBase, function (x) { return x.id === id; })[0];
      if (!item) { return; }
      var hidden = Dia.hiddenGroceries();
      hidden.push(id);
      Dia.store.set('groceryHidden', hidden);
   }

   var wasChecked = Dia.groceryChecked().indexOf(id) !== -1;
   Dia.setGroceryChecked(id, false);
   Dia.lastDeleted = { item: item, addedIndex: index, wasChecked: wasChecked };

   Dia.renderGroceries($('#grocery-list'));

   $('#grocery-toast-text').text(item.name + ' deleted.');
   bootstrap.Toast.getOrCreateInstance(document.getElementById('grocery-toast')).show();
});

$(document).on('click', '#grocery-undo', function () {
   var last = Dia.lastDeleted;
   if (!last) { return; }

   if (last.resetChecked) {
      // Undo "Reset list": tick the same items again
      Dia.store.set('groceryChecked', last.resetChecked);
   } else if (last.addedIndex !== -1) {
      var added = Dia.addedGroceries();
      added.splice(last.addedIndex, 0, last.item);
      Dia.store.set('groceryAdded', added);
   } else {
      Dia.store.set('groceryHidden', Dia.hiddenGroceries().filter(function (x) { return x !== last.item.id; }));
   }
   if (last.wasChecked) {
      Dia.setGroceryChecked(last.item.id, true);
   }
   Dia.lastDeleted = null;

   Dia.renderGroceries($('#grocery-list'));
   bootstrap.Toast.getOrCreateInstance(document.getElementById('grocery-toast')).hide();
});

// Put the cursor in the Name field when the form opens
$(document).on('shown.bs.modal', '#grocery-add-modal', function () {
   $('#grocery-name').trigger('focus');
});

/* ---------- Restaurants (restaurants.html) ---------- */

// Restaurants come from data/restaurants.json. Changes made in the app are saved in localStorage:
//   dia.restaurantsAdded   restaurants added with the + button
//   dia.restaurantsEdited  edits to restaurants from the JSON file, by id
//   dia.restaurantsHidden  ids of JSON restaurants that were deleted
//   dia.restaurantPrices   price level, 0 (not set) to 3 dollar signs, by id
Dia.restaurantBase = [];

Dia.restaurantsAdded = function () { return Dia.store.get('restaurantsAdded', []); };
Dia.restaurantsEdited = function () { return Dia.store.get('restaurantsEdited', {}); };
Dia.restaurantsHidden = function () { return Dia.store.get('restaurantsHidden', []); };
Dia.restaurantPrices = function () { return Dia.store.get('restaurantPrices', {}); };

// The list as shown: JSON restaurants (with edits, minus deleted ones) plus added ones, alphabetical by name
Dia.restaurants = function () {
   var edited = Dia.restaurantsEdited();
   var hidden = Dia.restaurantsHidden();
   var prices = Dia.restaurantPrices();

   var list = $.map(Dia.restaurantBase, function (r) {
      return hidden.indexOf(r.id) === -1 ? $.extend({}, r, edited[r.id]) : null;
   }).concat(Dia.restaurantsAdded());

   return $.map(list, function (r) {
      var price = prices.hasOwnProperty(r.id) ? prices[r.id] : (r.price || 0);
      return $.extend({}, r, { price: price });
   }).sort(function (a, b) {
      return Dia.sortName(a.name).localeCompare(Dia.sortName(b.name), 'en', { sensitivity: 'base' });
   });
};

// Alphabetical by name, ignoring a leading "The" ("The Early Bird Eatery" sorts under E)
Dia.sortName = function (name) {
   return (name || '').replace(/^the\s+/i, '');
};

Dia.findRestaurant = function (id) {
   return $.grep(Dia.restaurants(), function (r) { return r.id === id; })[0];
};

Dia.setRestaurantPrice = function (id, price) {
   var prices = Dia.restaurantPrices();
   prices[id] = price;
   Dia.store.set('restaurantPrices', prices);
};

/* ---------- Restaurants export: email the updated restaurants.json ---------- */

// Changes made in the app live only in this browser. "Export" copies the whole updated list to
// email, ready to paste over data/restaurants.json in the repo, and resets the count to 0.
// Once the new file is published, the saved changes match it and are cleared here automatically.
Dia.exportEmail = 'rharriso@nd.edu';
Dia.restaurantFields = ['id', 'name', 'cuisine', 'url', 'phone', 'description', 'orders', 'price'];

Dia.sameRestaurant = function (a, b) {
   return $.grep(['name', 'cuisine', 'url', 'phone', 'description', 'orders'], function (k) {
      return (a[k] || '') !== (b[k] || '');
   }).length === 0;
};

// Drop saved changes that data/restaurants.json already has (i.e. after an export was published)
Dia.pruneRestaurantChanges = function () {
   var base = {};
   $.each(Dia.restaurantBase, function (i, r) { base[r.id] = r; });

   var added = $.grep(Dia.restaurantsAdded(), function (r) { return !base[r.id]; });
   var addedIds = $.map(added, function (r) { return r.id; });

   var edited = Dia.restaurantsEdited();
   $.each(edited, function (id, r) {
      if (!base[id] || Dia.sameRestaurant(base[id], r)) { delete edited[id]; }
   });

   var hidden = $.grep(Dia.restaurantsHidden(), function (id) { return !!base[id]; });

   var prices = Dia.restaurantPrices();
   $.each(prices, function (id, price) {
      var keep = base[id] ? price !== (base[id].price || 0) : addedIds.indexOf(id) !== -1;
      if (!keep) { delete prices[id]; }
   });

   Dia.store.set('restaurantsAdded', added);
   Dia.store.set('restaurantsEdited', edited);
   Dia.store.set('restaurantsHidden', hidden);
   Dia.store.set('restaurantPrices', prices);
};

// What changed since the last export (or since the file, if nothing was exported yet), by name
Dia.restaurantChanges = function () {
   var base = $.map(Dia.restaurantBase, Dia.cleanRestaurant);
   return Dia.diffLists(Dia.exportReference('restaurantsExported', base), JSON.parse(Dia.restaurantsJSON()));
};

Dia.restaurantChangeCount = function () {
   return Dia.exportCount(Dia.restaurantChanges());
};

Dia.updateRestaurantExport = function () {
   Dia.updateExportButton($('#restaurant-export'), Dia.restaurantChangeCount());
};

// One restaurant as it's saved: same field order as the file, no price when it's not set
Dia.cleanRestaurant = function (r) {
   var out = {};
   $.each(Dia.restaurantFields, function (i, k) {
      if (r[k] !== undefined && r[k] !== '' && !(k === 'price' && !r[k])) { out[k] = r[k]; }
   });
   return out;
};

// The full list as it should be saved
Dia.restaurantsJSON = function () {
   return JSON.stringify($.map(Dia.restaurants(), Dia.cleanRestaurant), null, 3) + '\n';
};

// What gets copied for Restaurants
Dia.restaurantExport = function () {
   return {
      what: 'restaurant',
      file: 'restaurants.json',
      page: 'Restaurants',
      changes: Dia.restaurantChanges(),
      json: Dia.restaurantsJSON(),
      cleared: function () {
         Dia.markExported('restaurantsExported', $.map(Dia.restaurantBase, Dia.cleanRestaurant), JSON.parse(Dia.restaurantsJSON()));
         Dia.renderRestaurants($('#restaurant-list'));
      }
   };
};

$(document).on('click', '#restaurant-export', function () {
   Dia.showExport(Dia.restaurantExport());
});

/* ---------- Export dialog (shared by Restaurants and Shopping) ---------- */

// spec = { what: 'restaurant', file: 'restaurants.json', page: 'Restaurants',
//          changes: { added: [names], edited: [names], deleted: [names] }, json: '...' }
Dia.exportCount = function (changes) {
   return changes.added.length + (changes.edited || []).length + changes.deleted.length;
};

// After "Copy & Clear", the copied list is remembered as the new starting point, so the count
// goes back to 0 while everything stays on screen. When a new version of the JSON file is
// published, that starting point is dropped and the file is used again.
//   key: 'restaurantsExported' or 'groceriesExported'; base: the file's list
Dia.exportReference = function (key, base) {
   var saved = Dia.store.get(key, null);
   if (saved && saved.base === JSON.stringify(base)) { return saved.list; }
   if (saved) { Dia.store.set(key, null); }   // the file changed since: it's the new starting point
   return base;
};

Dia.markExported = function (key, base, list) {
   Dia.store.set(key, { base: JSON.stringify(base), list: list });
};

// Added / edited / deleted between two lists of {id, name, ...}
Dia.diffLists = function (before, after) {
   var byId = function (list) { var m = {}; $.each(list, function (i, x) { m[x.id] = x; }); return m; };
   var was = byId(before), now = byId(after);
   var changes = { added: [], edited: [], deleted: [] };
   $.each(after, function (i, x) {
      if (!was[x.id]) { changes.added.push(x.name); }
      else if (JSON.stringify(was[x.id]) !== JSON.stringify(x)) { changes.edited.push(x.name); }
   });
   $.each(before, function (i, x) {
      if (!now[x.id]) { changes.deleted.push(x.name); }
   });
   return changes;
};

// Shows the change count on an Export button, greyed out at 0
Dia.updateExportButton = function ($btn, n) {
   $btn.prop('disabled', n === 0)
      .attr('aria-label', 'Export ' + n + ' change' + (n === 1 ? '' : 's'))
      .find('.export-count').text('(' + n + ')');
};

// The email text: subject, a summary, how to publish, then the JSON between START and END lines
Dia.exportText = function (spec) {
   var c = spec.changes;
   var n = Dia.exportCount(c);
   var plural = function (k) { return k + ' ' + spec.what + (k === 1 ? '' : 's'); };
   var today = new Date().toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });
   var lines = [
      'To: ' + Dia.exportEmail,
      'Subject: Día ' + spec.file + ': ' + n + ' change' + (n === 1 ? '' : 's') + ' (' + today + ')',
      '',
      'Día ' + spec.page + ' changes, ' + today + ': ' + plural(n) + ' changed.',
      ''
   ];
   if (c.added.length) { lines.push('Added: ' + c.added.join(', ')); }
   if (c.edited && c.edited.length) { lines.push('Edited: ' + c.edited.join(', ')); }
   if (c.deleted.length) { lines.push('Deleted: ' + c.deleted.join(', ')); }
   lines.push(
      '',
      'HOW TO PUBLISH THESE CHANGES',
      '1. Copy everything between the START and END lines below (not the lines themselves).',
      '2. Open data/' + spec.file + ' in the dia repo, either in your editor or on GitHub.com (tap the pencil icon to edit).',
      '3. Select everything in the file and paste over it.',
      '4. Commit and push (e.g. "Update ' + spec.page.toLowerCase() + '"). GitHub Pages republishes in about a minute.',
      '',
      'If something looks wrong, fix it in the file before you commit. Nothing changes on the site until you push.',
      '',
      '----- START ' + spec.file + ' -----',
      spec.json.replace(/\n$/, ''),
      '----- END ' + spec.file + ' -----'
   );
   return lines.join('\n');
};

// Export opens a dialog listing the changes. "Copy & Clear" copies the email text above,
// ready to paste into a new email, then closes the dialog and resets the count to 0.
Dia.currentExport = null;

Dia.showExport = function (spec) {
   var c = spec.changes;
   if (!Dia.exportCount(c)) { return; }
   Dia.currentExport = spec;

   var $list = $('#export-list').empty();
   $.each([['Added', c.added], ['Edited', c.edited || []], ['Deleted', c.deleted]], function (i, group) {
      if (group[1].length) {
         $('<li></li>').append($('<strong></strong>').text(group[0] + ': '))
            .append(document.createTextNode(group[1].join(', '))).appendTo($list);
      }
   });
   $('#export-to').text(Dia.exportEmail);
   $('#export-copied').text('');
   bootstrap.Modal.getOrCreateInstance(document.getElementById('export-modal')).show();
};

$(document).on('click', '#export-copy', function () {
   if (!Dia.currentExport) { return; }
   var spec = Dia.currentExport;
   var text = Dia.exportText(spec);
   var done = function () {
      spec.cleared();
      Dia.currentExport = null;
      bootstrap.Modal.getOrCreateInstance(document.getElementById('export-modal')).hide();
   };

   if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(text).then(done, function () { Dia.copyFallback(text, done); });
   } else {
      Dia.copyFallback(text, done);
   }
});

// Older browsers / plain http: copy through a hidden text box
Dia.copyFallback = function (text, done) {
   var $t = $('<textarea readonly></textarea>').val(text).css({ position: 'fixed', top: 0, left: '-9999px' }).appendTo('body');
   $t[0].select();
   try { document.execCommand('copy'); done(); }
   catch (e) { $('#export-copied').text('Couldn’t copy. Please try again.'); }
   $t.remove();
};

// "(555) 010-1234" -> "tel:5550101234"
Dia.telHref = function (phone) {
   return 'tel:' + phone.replace(/(?!^\+)[^\d]/g, '');
};

// Price: three dollar signs, black up to the price level, light gray after
Dia.fillPrice = function ($price, price) {
   $price.attr('data-price', price).find('.price-btn').each(function (i) {
      var on = i < price;
      $(this).toggleClass('is-on', on);
      if ($(this).is('button')) { $(this).attr('aria-pressed', on); }
   });
};

// In the form they're buttons; on a card (readOnly) they only show the price,
// which is changed with the pencil
Dia.buildPrice = function ($price, price, name, readOnly) {
   $price.empty();
   for (var n = 1; n <= 3; n++) {
      if (readOnly) {
         $('<span class="price-btn" aria-hidden="true"><i class="fa-solid fa-dollar-sign"></i></span>').appendTo($price);
      } else {
         $('<button type="button" class="price-btn"><i class="fa-solid fa-dollar-sign" aria-hidden="true"></i></button>')
            .attr({ 'data-value': n, 'aria-label': 'Price ' + (name ? 'for ' + name + ': ' : '') + new Array(n + 1).join('$') })
            .appendTo($price);
      }
   }
   Dia.fillPrice($price, price);
};

// Tapping a $ sets the price; tapping the current top $ again clears it
Dia.priceValue = function ($btn) {
   var value = $btn.data('value');
   var current = parseInt($btn.closest('.price-rating').attr('data-price'), 10) || 0;
   return value === current ? 0 : value;
};

Dia.buildRestaurantList = function ($list) {
   $.getJSON('data/restaurants.json')
      .done(function (items) {
         Dia.restaurantBase = items;
         Dia.pruneRestaurantChanges();
         Dia.renderRestaurants($list);
      })
      .fail(function () {
         $list.html('<div class="alert alert-warning">Couldn’t load the restaurants. ' +
            'Open the app through the web server (e.g. http://localhost/dia/), not as a file.</div>');
      });
};

// Two drop-downs at the top: "Food type" and "Price". Both apply at once.
// The counts in each drop-down take the other one into account,
// e.g. with "$$" chosen, "Italian (1)" means one $$ Italian place.
Dia.priceLabels = { 1: '$', 2: '$$', 3: '$$$' };

// Favorites: the starred restaurants (ids), saved on this device only
Dia.favoritesFilter = '__favorites';
Dia.restaurantFavorites = function () { return Dia.store.get('restaurantFavorites', []); };
Dia.isFavorite = function (r) { return Dia.restaurantFavorites().indexOf(r.id) !== -1; };

Dia.matchesCuisine = function (r, cuisine) {
   if (cuisine === Dia.favoritesFilter) { return Dia.isFavorite(r); }
   return !cuisine || r.cuisine === cuisine;
};
Dia.matchesPrice = function (r, price) { return !price || r.price === price; };

Dia.buildRestaurantFilters = function (all) {
   var cuisine = Dia.store.get('restaurantFilter', '');
   var price = parseInt(Dia.store.get('restaurantPriceFilter', 0), 10) || 0;

   // Food types: every type on the list, A–Z
   var types = [];
   $.each(all, function (i, r) {
      if (r.cuisine && types.indexOf(r.cuisine) === -1) {
         types.push(r.cuisine);
      }
   });
   types.sort(function (a, b) { return a.localeCompare(b); });
   if (cuisine !== Dia.favoritesFilter && types.indexOf(cuisine) === -1) {
      cuisine = '';   // that type is no longer on the list
   }

   var atPrice = $.grep(all, function (r) { return Dia.matchesPrice(r, price); });
   var ofType = $.grep(all, function (r) { return Dia.matchesCuisine(r, cuisine); });
   var count = function (list, test) { return $.grep(list, test).length; };

   var $type = $('#restaurant-filter').empty()
      .append($('<option value=""></option>').text('All food types'))
      .append('<hr>')
      .append($('<option></option>').val(Dia.favoritesFilter)
         .text('Favorites (' + count(atPrice, Dia.isFavorite) + ')'))
      .append('<hr>');
   $.each(types, function (i, type) {
      var n = count(atPrice, function (r) { return r.cuisine === type; });
      $('<option></option>').val(type).text(type + ' (' + n + ')').appendTo($type);
   });
   $type.val(cuisine);

   var $price = $('#restaurant-price-filter').empty()
      .append($('<option value="0"></option>').text('Any price'));
   $.each([1, 2, 3], function (i, level) {
      var n = count(ofType, function (r) { return r.price === level; });
      $('<option></option>').val(level).text(Dia.priceLabels[level] + ' (' + n + ')').appendTo($price);
   });
   $price.val(String(price));

   $('#restaurant-reset').prop('disabled', !cuisine && !price);
   return { cuisine: cuisine, price: price };
};

// Star / unstar a restaurant
$(document).on('click', '.restaurant-fav', function () {
   var id = $(this).data('id');
   var favs = Dia.restaurantFavorites();
   var i = favs.indexOf(id);
   if (i === -1) { favs.push(id); } else { favs.splice(i, 1); }
   Dia.store.set('restaurantFavorites', favs);
   Dia.renderRestaurants($('#restaurant-list'));
});

$(document).on('click', '#restaurant-reset', function () {
   Dia.store.set('restaurantFilter', '');
   Dia.store.set('restaurantPriceFilter', 0);
   Dia.renderRestaurants($('#restaurant-list'));
});

$(document).on('change', '#restaurant-filter', function () {
   Dia.store.set('restaurantFilter', $(this).val());
   Dia.renderRestaurants($('#restaurant-list'));
});

$(document).on('change', '#restaurant-price-filter', function () {
   Dia.store.set('restaurantPriceFilter', parseInt($(this).val(), 10) || 0);
   Dia.renderRestaurants($('#restaurant-list'));
});

Dia.renderRestaurants = function ($list) {
   var all = Dia.restaurants();
   var f = Dia.buildRestaurantFilters(all);
   Dia.updateRestaurantExport();
   var items = $.grep(all, function (r) {
      return Dia.matchesCuisine(r, f.cuisine) && Dia.matchesPrice(r, f.price);
   });
   $list.empty();

   if (!all.length) {
      $list.append('<p class="text-body-secondary">No restaurants yet. Tap + to add one.</p>');
      return;
   }
   if (!items.length) {
      $list.append('<p class="text-body-secondary">No restaurants match both choices. Try another food type or price.</p>');
      return;
   }

   var $row = $('<div class="row row-cols-1 row-cols-md-2 g-3"></div>').appendTo($list);

   $.each(items, function (i, r) {
      var $body = $('<div class="card-body"></div>');

      // Top row: the name, and the favorite star in the top right
      var $top = $('<div class="d-flex justify-content-between align-items-start gap-2"></div>').appendTo($body);

      // Name: orange link to the website (plain text if there's no website)
      var $name = $('<h3 class="restaurant-name"></h3>').appendTo($top);
      if (r.url) {
         $('<a target="_blank" rel="noopener"></a>').attr('href', r.url).text(r.name)
            .append(' <i class="fa-solid fa-arrow-up-right-from-square restaurant-ext" aria-hidden="true"></i>')
            .appendTo($name);
      } else {
         $name.text(r.name);
      }

      var fav = Dia.isFavorite(r);
      $('<button type="button" class="btn restaurant-fav"></button>')
         .toggleClass('is-on', fav)
         .attr({ 'data-id': r.id, 'aria-pressed': fav ? 'true' : 'false',
                 'aria-label': 'Favorite ' + r.name, title: fav ? 'Remove from favorites' : 'Add to favorites' })
         .append($('<i aria-hidden="true"></i>').addClass(fav ? 'fa-solid fa-star' : 'fa-regular fa-star'))
         .appendTo($top);

      $('<p class="restaurant-desc"></p>').text(r.description).appendTo($body);

      if (r.phone) {
         $('<a class="restaurant-phone"></a>').attr('href', Dia.telHref(r.phone))
            .append('<i class="fa-solid fa-phone me-2" aria-hidden="true"></i>')
            .append(document.createTextNode(r.phone))
            .appendTo($body);
      }

      // "Usual order ▾": what we normally get here, opens below (like a dish's Recipe)
      var ordersId = 'restaurant-orders-' + r.id;
      $('<div class="restaurant-orders"></div>')
         .append($('<button type="button" class="btn dish-toggle collapsed" data-bs-toggle="collapse" aria-expanded="false"></button>')
            .attr({ 'data-bs-target': '#' + ordersId, 'aria-controls': ordersId })
            .append('Usual order <i class="fa-solid fa-chevron-down dish-chevron" aria-hidden="true"></i>'))
         .append($('<div class="collapse"></div>').attr('id', ordersId)
            .append($('<div class="restaurant-orders-text"></div>')
               .text(r.orders || 'Nothing yet. Tap the pencil to add what you usually order.')
               .toggleClass('text-body-secondary fst-italic', !r.orders)))
         .appendTo($body);

      // Bottom row, evenly spaced: price ($ to $$$), food-type label, edit + delete
      var $price = $('<div class="price-rating price-rating-static" role="img"></div>')
         .attr({ 'data-id': r.id, 'aria-label': 'Price: ' + (r.price ? new Array(r.price + 1).join('$') : 'not set') });
      Dia.buildPrice($price, r.price, r.name, true);

      var $actions = $('<div class="restaurant-actions d-flex"></div>')
         .append($('<button type="button" class="btn restaurant-edit"><i class="fa-solid fa-pencil" aria-hidden="true"></i></button>')
            .attr({ 'data-id': r.id, 'aria-label': 'Edit ' + r.name, title: 'Edit' }))
         .append($('<button type="button" class="btn restaurant-delete"><i class="fa-solid fa-trash-can" aria-hidden="true"></i></button>')
            .attr({ 'data-id': r.id, 'aria-label': 'Delete ' + r.name, title: 'Delete' }));

      var $footer = $('<div class="card-footer restaurant-footer d-flex justify-content-between align-items-center"></div>')
         .append($price);
      if (r.cuisine) {
         $('<span class="restaurant-cuisine"></span>').text(r.cuisine).appendTo($footer);
      }
      $footer.append($actions);

      $('<div class="col"></div>')
         .append($('<div class="card restaurant-card h-100"></div>').attr('id', 'restaurant-' + r.id).append($body).append($footer))
         .appendTo($row);
   });
};

// $ taps in the form just change the form
$(document).on('click', '#restaurant-price-input .price-btn', function () {
   var $btn = $(this);
   Dia.fillPrice($btn.closest('.price-rating'), Dia.priceValue($btn));
});

// Unique id from the name, e.g. "Corner Café" -> "corner-cafe" (or "corner-cafe-2")
Dia.restaurantId = function (name) {
   var base = name.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'restaurant';
   var taken = Dia.restaurantBase.concat(Dia.restaurantsAdded()).map(function (r) { return r.id; });
   var id = base;
   var n = 2;
   while (taken.indexOf(id) !== -1) {
      id = base + '-' + n++;
   }
   return id;
};

// Open the form, empty for "add" or filled in for "edit"
Dia.openRestaurantForm = function (r) {
   var $form = $('#restaurant-form');
   $form[0].reset();
   $form.removeClass('was-validated');

   $('#restaurant-id').val(r ? r.id : '');
   $('#restaurant-name').val(r ? r.name : '');
   $('#restaurant-description').val(r ? r.description : '');
   $('#restaurant-cuisine').val(r && r.cuisine ? r.cuisine : '');
   $('#restaurant-url').val(r && r.url ? r.url : '');
   $('#restaurant-phone').val(r && r.phone ? r.phone : '');
   $('#restaurant-orders').val(r && r.orders ? r.orders : '');
   Dia.buildPrice($('#restaurant-price-input'), r ? r.price : 0);

   $('#restaurant-modal-title').text(r ? 'Edit Restaurant' : 'Add a Restaurant');
   $('#restaurant-save').text(r ? 'Save changes' : 'Add restaurant');

   bootstrap.Modal.getOrCreateInstance(document.getElementById('restaurant-modal')).show();
};

$(document).on('click', '#restaurant-add-btn', function () {
   Dia.openRestaurantForm(null);
});

$(document).on('click', '.restaurant-edit', function () {
   Dia.openRestaurantForm(Dia.findRestaurant($(this).data('id')));
});

$(document).on('shown.bs.modal', '#restaurant-modal', function () {
   $('#restaurant-name').trigger('focus');
});

$(document).on('submit', '#restaurant-form', function (e) {
   e.preventDefault();
   var form = this;

   if (!form.checkValidity()) {
      $(form).addClass('was-validated');
      return;
   }

   var editId = $('#restaurant-id').val();
   var name = $.trim($('#restaurant-name').val());
   var item = {
      id: editId || Dia.restaurantId(name),
      name: name,
      description: $.trim($('#restaurant-description').val())
   };
   var cuisine = $.trim($('#restaurant-cuisine').val());
   item.cuisine = cuisine.charAt(0).toUpperCase() + cuisine.slice(1);   // "thai" and "Thai" group together

   var url = $.trim($('#restaurant-url').val());
   if (url) {
      item.url = /^https?:\/\//i.test(url) ? url : 'https://' + url;
   }
   var phone = $.trim($('#restaurant-phone').val());
   if (phone) {
      item.phone = phone;
   }
   var orders = $.trim($('#restaurant-orders').val());
   if (orders) {
      item.orders = orders;
   }
   var price = parseInt($('#restaurant-price-input').attr('data-price'), 10) || 0;

   var added = Dia.restaurantsAdded();
   var addedIndex = -1;
   $.each(added, function (i, r) { if (r.id === item.id) { addedIndex = i; } });

   if (!editId) {
      added.push(item);                       // new restaurant
      Dia.store.set('restaurantsAdded', added);
   } else if (addedIndex !== -1) {
      added[addedIndex] = item;               // edit one added in the app
      Dia.store.set('restaurantsAdded', added);
   } else {
      var edited = Dia.restaurantsEdited();   // edit one from the JSON file
      edited[item.id] = item;
      Dia.store.set('restaurantsEdited', edited);
   }
   Dia.setRestaurantPrice(item.id, price);

   // If the drop-downs would hide the saved restaurant, reset them so it's visible
   var cuisineFilter = Dia.store.get('restaurantFilter', '');
   var priceFilter = parseInt(Dia.store.get('restaurantPriceFilter', 0), 10) || 0;
   if ((cuisineFilter && cuisineFilter !== item.cuisine) || (priceFilter && priceFilter !== price)) {
      Dia.store.set('restaurantFilter', '');
      Dia.store.set('restaurantPriceFilter', 0);
   }

   Dia.renderRestaurants($('#restaurant-list'));
   bootstrap.Modal.getOrCreateInstance(document.getElementById('restaurant-modal')).hide();

   // Briefly highlight the new or changed card
   var $card = $('#restaurant-' + item.id).addClass('just-added');
   if ($card.length) {
      $card[0].scrollIntoView({ behavior: 'smooth', block: 'center' });
      setTimeout(function () { $card.removeClass('just-added'); }, 1800);
   }
});

// Delete, with a 30-second Undo
Dia.lastDeletedRestaurant = null;

$(document).on('click', '.restaurant-delete', function () {
   var id = $(this).data('id');
   var item = Dia.findRestaurant(id);
   if (!item) { return; }

   var added = Dia.restaurantsAdded();
   var index = -1;
   $.each(added, function (i, r) { if (r.id === id) { index = i; } });

   if (index !== -1) {
      added.splice(index, 1);
      Dia.store.set('restaurantsAdded', added);
   } else {
      var hidden = Dia.restaurantsHidden();
      hidden.push(id);
      Dia.store.set('restaurantsHidden', hidden);
   }
   Dia.lastDeletedRestaurant = { item: item, addedIndex: index };

   Dia.renderRestaurants($('#restaurant-list'));
   $('#restaurant-toast-text').text(item.name + ' deleted.');
   bootstrap.Toast.getOrCreateInstance(document.getElementById('restaurant-toast')).show();
});

$(document).on('click', '#restaurant-undo', function () {
   var last = Dia.lastDeletedRestaurant;
   if (!last) { return; }

   if (last.addedIndex !== -1) {
      var added = Dia.restaurantsAdded();
      var restored = $.extend({}, last.item);
      delete restored.price;   // the price lives in dia.restaurantPrices
      added.splice(last.addedIndex, 0, restored);
      Dia.store.set('restaurantsAdded', added);
   } else {
      Dia.store.set('restaurantsHidden', Dia.restaurantsHidden().filter(function (x) { return x !== last.item.id; }));
   }
   Dia.lastDeletedRestaurant = null;

   Dia.renderRestaurants($('#restaurant-list'));
   bootstrap.Toast.getOrCreateInstance(document.getElementById('restaurant-toast')).hide();
});

/* ---------- Dishes (monday-breakfast.html … sunday-snacks.html) ---------- */

// Each meal page reads its own file, e.g. data/meals/monday-breakfast.json.
// Changes made in the app are saved per page in localStorage, e.g. dia.dishes.monday-breakfast:
//   { order: [ids in the order you dragged them], added: [dishes added with +],
//     edited: { id: dish } (edits to dishes from the JSON file), hidden: [deleted JSON dish ids] }
Dia.dishPage = '';
Dia.dishBase = [];

Dia.dishState = function () {
   var state = Dia.store.get('dishes.' + Dia.dishPage, {});
   return {
      order: state.order || [],
      added: state.added || [],
      edited: state.edited || {},
      hidden: state.hidden || []
   };
};

Dia.saveDishState = function (state) {
   Dia.store.set('dishes.' + Dia.dishPage, state);
};

// The list as shown: JSON dishes (with edits, minus deleted) + added ones, in your saved order.
// Dishes not in the saved order yet (e.g. new in the JSON file) go at the end.
Dia.dishes = function () {
   var state = Dia.dishState();
   var list = $.map(Dia.dishBase, function (d) {
      return state.hidden.indexOf(d.id) === -1 ? $.extend({}, d, state.edited[d.id]) : null;
   }).concat(state.added);

   return list
      .map(function (d, i) {
         var pos = state.order.indexOf(d.id);
         return { dish: d, key: pos === -1 ? state.order.length + i : pos };
      })
      .sort(function (a, b) { return a.key - b.key; })
      .map(function (x) { return x.dish; });
};

Dia.findDish = function (id) {
   return $.grep(Dia.dishes(), function (d) { return d.id === id; })[0];
};

Dia.buildDishList = function ($list) {
   Dia.dishPage = $list.data('page');
   $.getJSON('data/meals/' + Dia.dishPage + '.json')
      .done(function (items) {
         Dia.dishBase = items;
         Dia.renderDishes($list);
      })
      .fail(function () {
         $list.html('<div class="alert alert-warning">Couldn’t load the dishes for this page. ' +
            'Open the app through the web server (e.g. http://localhost/dia/), not as a file.</div>');
      });
};

Dia.renderDishes = function ($list) {
   var items = Dia.dishes();

   if ($list.hasClass('ui-sortable')) {
      $list.sortable('destroy');
   }
   $list.empty();

   if (!items.length) {
      $list.append('<p class="text-body-secondary text-center">No dishes yet. Tap + to add one.</p>');
      return;
   }

   $.each(items, function (i, d) {
      var recipeId = 'dish-recipe-' + d.id;

      var $text = $('<div class="dish-text flex-grow-1"></div>')
         .append($('<h3 class="dish-name"></h3>').text(d.name));
      if (d.description) {
         $text.append($('<p class="dish-desc"></p>').text(d.description));
      }

      // Small "Recipe" drop-down button that opens the card further
      $('<button type="button" class="btn dish-toggle collapsed" data-bs-toggle="collapse" aria-expanded="false"></button>')
         .attr({ 'data-bs-target': '#' + recipeId, 'aria-controls': recipeId })
         .append('Recipe <i class="fa-solid fa-chevron-down dish-chevron" aria-hidden="true"></i>')
         .appendTo($text);

      var $actions = $('<div class="dish-actions d-flex align-items-center"></div>')
         .append($('<button type="button" class="btn dish-edit"><i class="fa-solid fa-pencil" aria-hidden="true"></i></button>')
            .attr({ 'data-id': d.id, 'aria-label': 'Edit ' + d.name, title: 'Edit' }))
         .append($('<button type="button" class="btn dish-delete"><i class="fa-solid fa-trash-can" aria-hidden="true"></i></button>')
            .attr({ 'data-id': d.id, 'aria-label': 'Delete ' + d.name, title: 'Delete' }))
         .append($('<span class="dish-handle" title="Drag to reorder"><i class="fa-solid fa-grip-vertical" aria-hidden="true"></i></span>')
            .attr('aria-label', 'Drag to move ' + d.name));

      var $recipe = $('<div class="collapse"></div>').attr('id', recipeId)
         .append($('<div class="dish-recipe"></div>').text(d.recipe || 'No recipe yet. Tap the pencil to add one.')
            .toggleClass('text-body-secondary fst-italic', !d.recipe));

      $('<div class="card dish-card"></div>')
         .attr({ id: 'dish-' + d.id, 'data-id': d.id })
         .append($('<div class="card-body d-flex align-items-start"></div>').append($text).append($actions))
         .append($recipe)
         .appendTo($list);
   });

   // Drag the six-dot grip to reorder (jQuery UI sortable; Touch Punch adds finger support)
   $list.sortable({
      items: '> .dish-card',
      handle: '.dish-handle',
      axis: 'y',
      containment: 'parent',
      tolerance: 'pointer',
      placeholder: 'dish-placeholder',
      forcePlaceholderSize: true,
      update: function () {
         var state = Dia.dishState();
         state.order = $list.children('.dish-card').map(function () { return $(this).data('id'); }).get();
         Dia.saveDishState(state);
      }
   });
};

// Unique id from the name, e.g. "Oatmeal with berries" -> "oatmeal-with-berries"
Dia.dishId = function (name) {
   var base = name.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
      .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'dish';
   var taken = Dia.dishBase.concat(Dia.dishState().added).map(function (d) { return d.id; });
   var id = base;
   var n = 2;
   while (taken.indexOf(id) !== -1) {
      id = base + '-' + n++;
   }
   return id;
};

// Open the form, empty for "add" or filled in for "edit"
Dia.openDishForm = function (d) {
   var $form = $('#dish-form');
   $form[0].reset();
   $form.removeClass('was-validated');

   $('#dish-id').val(d ? d.id : '');
   $('#dish-name').val(d ? d.name : '');
   $('#dish-description').val(d && d.description ? d.description : '');
   $('#dish-recipe').val(d && d.recipe ? d.recipe : '');

   $('#dish-modal-title').text(d ? 'Edit dish' : 'Add a dish');
   $('#dish-save').text(d ? 'Save changes' : 'Add dish');

   bootstrap.Modal.getOrCreateInstance(document.getElementById('dish-modal')).show();
};

$(document).on('click', '#dish-add-btn', function () {
   Dia.openDishForm(null);
});

$(document).on('click', '.dish-edit', function () {
   Dia.openDishForm(Dia.findDish($(this).data('id')));
});

$(document).on('shown.bs.modal', '#dish-modal', function () {
   $('#dish-name').trigger('focus');
});

$(document).on('submit', '#dish-form', function (e) {
   e.preventDefault();
   var form = this;

   if (!form.checkValidity()) {
      $(form).addClass('was-validated');
      return;
   }

   var editId = $('#dish-id').val();
   var name = $.trim($('#dish-name').val());
   var dish = { id: editId || Dia.dishId(name), name: name };

   var description = $.trim($('#dish-description').val());
   if (description) {
      dish.description = description;
   }
   var recipe = $.trim($('#dish-recipe').val());
   if (recipe) {
      dish.recipe = recipe;
   }

   var state = Dia.dishState();
   var addedIndex = -1;
   $.each(state.added, function (i, d) { if (d.id === dish.id) { addedIndex = i; } });

   if (!editId) {
      state.added.push(dish);              // new dish (shows at the bottom)
   } else if (addedIndex !== -1) {
      state.added[addedIndex] = dish;      // edit one added in the app
   } else {
      state.edited[dish.id] = dish;        // edit one from the JSON file
   }
   Dia.saveDishState(state);

   var $list = $('#dish-list');
   Dia.renderDishes($list);
   bootstrap.Modal.getOrCreateInstance(document.getElementById('dish-modal')).hide();

   // Briefly highlight the new or changed dish
   var $card = $('#dish-' + dish.id).addClass('just-added');
   if ($card.length) {
      $card[0].scrollIntoView({ behavior: 'smooth', block: 'center' });
      setTimeout(function () { $card.removeClass('just-added'); }, 1800);
   }
});

// Delete, with a 30-second Undo
Dia.lastDeletedDish = null;

$(document).on('click', '.dish-delete', function () {
   var id = $(this).data('id');
   var dish = Dia.findDish(id);
   if (!dish) { return; }

   var state = Dia.dishState();
   var before = $.extend(true, {}, state);   // a copy, so Undo can put everything back as it was
   var index = -1;
   $.each(state.added, function (i, d) { if (d.id === id) { index = i; } });

   if (index !== -1) {
      state.added.splice(index, 1);
   } else {
      state.hidden.push(id);
   }
   Dia.saveDishState(state);
   Dia.lastDeletedDish = { page: Dia.dishPage, state: before };

   Dia.renderDishes($('#dish-list'));
   $('#dish-toast-text').text(dish.name + ' deleted.');
   bootstrap.Toast.getOrCreateInstance(document.getElementById('dish-toast')).show();
});

$(document).on('click', '#dish-undo', function () {
   var last = Dia.lastDeletedDish;
   if (!last || last.page !== Dia.dishPage) { return; }

   Dia.saveDishState(last.state);
   Dia.lastDeletedDish = null;

   Dia.renderDishes($('#dish-list'));
   bootstrap.Toast.getOrCreateInstance(document.getElementById('dish-toast')).hide();
});

// After the 30 seconds (or closing the message), the delete can no longer be undone
$(document).on('hidden.bs.toast', '#dish-toast', function () {
   Dia.lastDeletedDish = null;
});

/* ---------- Home page backdrop ---------- */

// One of these photos is picked at random each time the home page opens
// (never the same one twice in a row). Add or remove files here.
Dia.homeBackdrops = [
   'img/food images/food-1.jpg',
   'img/food images/food-2.jpg',
   'img/food images/food-3.jpg',
   'img/food images/food-4.jpg',
   'img/food images/food-5.jpg'
];

Dia.setHomeBackdrop = function () {
   var list = Dia.homeBackdrops;
   var last = Dia.store.get('homeBackdrop', -1);
   var pick = Math.floor(Math.random() * list.length);
   if (list.length > 1 && pick === last) {
      pick = (pick + 1 + Math.floor(Math.random() * (list.length - 1))) % list.length;
   }
   Dia.store.set('homeBackdrop', pick);
   // Full address, because the CSS file (in css/) would otherwise read the path from its own folder
   var src = new URL(list[pick], document.baseURI).href;
   document.body.style.setProperty('--home-bg', 'url("' + src + '")');
};

/* ---------- Footer (every page) ---------- */

// Bottom nav buttons. "page" marks which one is the current screen.
Dia.footerNav = [
   { id: 'back',     label: 'Back',     icon: 'fa-arrow-left' },
   { id: 'menus',    label: 'Menus',    icon: 'fa-utensils',      href: 'menus.html',    pages: ['menus.html'].concat(Dia.allMealPages()) },
   { id: 'shopping', label: 'Shopping', icon: 'fa-cart-shopping', href: 'shopping.html', pages: ['shopping.html'] },
   { id: 'restaurants', label: 'Restaurants', icon: 'fa-store', href: 'restaurants.html', pages: ['restaurants.html'] }
];

Dia.currentPage = function () {
   return window.location.pathname.split('/').pop() || 'index.html';
};

// Go to the previous page; if there isn't one in this app (e.g. opened from a bookmark), go Home
// Pages whose Back button always goes to a fixed page instead of the previous one
Dia.backTo = {
   'menus.html': 'index.html'
};

Dia.goBack = function () {
   var fixed = Dia.backTo[Dia.currentPage()];
   if (fixed) {
      window.location.href = fixed;
      return;
   }

   var cameFromApp = document.referrer && document.referrer.indexOf(window.location.origin) === 0;
   if (cameFromApp && window.history.length > 1) {
      window.history.back();
   } else {
      window.location.href = 'index.html';
   }
};

Dia.buildFooter = function () {
   var year = new Date().getFullYear();
   var page = Dia.currentPage();

   var $nav = $('<nav class="footer-nav d-flex justify-content-around" aria-label="App"></nav>');

   $.each(Dia.footerNav, function (i, btn) {
      var isCurrent = !!(btn.pages && btn.pages.indexOf(page) !== -1);
      var $btn = btn.href
         ? $('<a class="footer-nav-btn"></a>').attr('href', btn.href)
         : $('<button type="button" class="footer-nav-btn"></button>');

      $btn.attr('id', 'footer-' + btn.id)
         .toggleClass('active', isCurrent)
         .attr('aria-current', isCurrent ? 'page' : null)
         .append($('<i class="fa-solid" aria-hidden="true"></i>').addClass(btn.icon))
         .append($('<span class="footer-nav-label"></span>').text(btn.label))
         .appendTo($nav);
   });

   $('<footer class="footer-dia"></footer>')
      .append($nav)
      .append($('<div class="footer-copy container-fluid"></div>')
         .append($('<small></small>').text('© ' + year + ' Randal Sean Harrison, PhD')))
      .appendTo('body');

   // Leave room at the bottom of the page for the pinned footer
   var padForNav = function () {
      var h = $('.footer-dia').outerHeight();
      $('body').css('padding-bottom', h);
      document.documentElement.style.setProperty('--footer-h', h + 'px');   // used by the floating add button
   };
   padForNav();
   $(window).on('resize', padForNav);
};

$(document).on('click', '#footer-back', function () {
   Dia.goBack();
});

/* ---------- Init ---------- */

$(function () {
   Dia.buildFooter();

   if ($('body').hasClass('home')) {
      Dia.setHomeBackdrop();
   }

   var $accordion = $('#days-accordion');
   if ($accordion.length) {
      Dia.buildDaysAccordion($accordion);
   }

   var $groceries = $('#grocery-list');
   if ($groceries.length) {
      Dia.buildGroceryList($groceries);
   }

   var $restaurants = $('#restaurant-list');
   if ($restaurants.length) {
      Dia.buildRestaurantList($restaurants);
   }

   var $dishes = $('#dish-list');
   if ($dishes.length) {
      Dia.buildDishList($dishes);
   }
});
