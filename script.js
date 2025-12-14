$(document).ready(function () {
  var allItemsArray = [];
  var allCategories = new Set();

  function extractAssetId(iconId) {
    if (!iconId || typeof iconId !== "string") {
      return null;
    }

    var match = iconId.match(/rbxassetid:\/\/(\d+)/i);
    return match ? match[1] : null;
  }

  function resolveAssetImage(iconId) {
    var assetId = extractAssetId(iconId);
    if (!assetId) {
      return null;
    }

    return "rbx_assets/" + assetId + ".png";
  }

  function renderCheckbox(label, value) {
    return (
      "<div style='margin:4px 0;'>" +
        "<strong>" + label + ":</strong> " +
        "<input type='checkbox' disabled " +
        (value ? "checked" : "") +
        ">" +
      "</div>"
    );
  }

  function createGridItem(entry) {
    var item = entry.item;
    var name = entry.name;
    var imagePath = resolveAssetImage(item.IconID);
    var categories = item.Categories || [];
    
    var $gridItem = $("<div>")
      .addClass("grid-item")
      .attr("data-name", name)
      .attr("data-categories", categories.join(","));
    
    if (imagePath) {
      var $img = $("<img>")
        .attr("src", imagePath)
        .attr("alt", name)
        .on("error", function() {
          $(this).replaceWith($("<span>").text(name.charAt(0)).css({
            "font-size": "24px",
            "color": "#274690"
          }));
        });
      $gridItem.append($img);
    } else {
      $gridItem.append($("<span>").text(name.charAt(0)).css({
        "font-size": "24px",
        "color": "#274690"
      }));
    }
    
    var $tooltip = $("<div>").addClass("tooltip").text(name);
    $gridItem.append($tooltip);
    
    $gridItem.on("click", function() {
      $("#search-input").val(name);
      $("#search-form").submit();
    });
    
    return $gridItem;
  }

  function renderGrid(category) {
    $("#items-grid").empty();
    
    var filteredItems = allItemsArray;
    
    if (category && category !== "all") {
      filteredItems = allItemsArray.filter(function(entry) {
        var categories = entry.item.Categories || [];
        return categories.includes(category);
      });
    }
    
    filteredItems.forEach(function(entry) {
      var $gridItem = createGridItem(entry);
      $("#items-grid").append($gridItem);
    });
  }

  $.getJSON("items.json", function (data) {
    if (!data || !data.items) {
      console.error("Invalid JSON structure:", data);
      $("#debug").text("Failed to load items.json (invalid structure)");
      return;
    }

    var itemsObject = data.items;
    var names = [];

    Object.keys(itemsObject).forEach(function (key) {
      var item = itemsObject[key];
      var name = item.Name || key;
      names.push(name);
      allItemsArray.push({ key: key, item: item, name: name });
      
      if (item.Categories && Array.isArray(item.Categories)) {
        item.Categories.forEach(function(cat) {
          allCategories.add(cat);
        });
      }
    });

    names.sort();

    names.forEach(function (name) {
      $("#name-list").append(
        "<option value=\"" + name + "\">"
      );
    });

    allItemsArray.sort(function(a, b) {
      return a.name.localeCompare(b.name);
    });

    var sortedCategories = Array.from(allCategories).sort();
    sortedCategories.forEach(function(cat) {
      $("#category-select").append(
        $("<option>").val(cat).text(cat)
      );
    });

    renderGrid("all");

    $("#debug").text("Loaded " + names.length + " items");
  });

  $("#category-select").on("change", function() {
    var selectedCategory = $(this).val();
    renderGrid(selectedCategory);
  });

  $("#search-form").submit(function (event) {
    event.preventDefault();

    var input = $("#search-input").val().trim().toLowerCase();
    if (!input) {
      $("#search-result").html("<p>Please enter an item name.</p>");
      return;
    }

    $.getJSON("items.json", function (data) {
      var results = [];
      var itemsObject = data.items;

      Object.keys(itemsObject).forEach(function (key) {
        var item = itemsObject[key];
        var name = (item.Name || key).toLowerCase();

        if (name === input) {
          results.push({ key: key, item: item });
        }
      });

      displayResults(results);
    });
  });

  function displayResults(results) {
    var output = "";

    if (results.length === 0) {
      output = "<p>No results found.</p>";
    } else {
      results.forEach(function (entry) {
        var key = entry.key;
        var item = entry.item;

        output += "<div class='item-result'>";

        var imagePath = resolveAssetImage(item.IconID);

        if (imagePath) {
          output += "<div class='item-icon'>";
          output += "<img "
                 + "src='" + imagePath + "' "
                 + "alt='Icon for " + (item.Name || key) + "' "
                 + "style='max-width:128px;max-height:128px;image-rendering:pixelated;' "
                 + "onerror=\"this.style.display='none'\">";
          output += "</div>";
        }

        output += "<h3>" + (item.Name || key) + "</h3>";
        output += "<p><strong>Description:</strong> " + (item.Description || "N/A") + "</p>";
        output += "<p><strong>Amount:</strong> " + (item.Amount ?? "N/A") + "</p>";

        output += "<p><strong>Buy Price:</strong> " +
          (item.BuyPrice === false ? "Not Purchasable" : item.BuyPrice ?? "N/A") +
          "</p>";
        output += "<p><strong>Sell Price:</strong> " + (item.SellPrice ?? "N/A") + "</p>";

        output += "<p><strong>Rarity:</strong> " + (item.Rarity ?? "N/A") + "</p>";
        output += "<p><strong>Categories:</strong> " +
          (item.Categories ? item.Categories.join(", ") : "N/A") +
          "</p>";
        output += "<p><strong>Stat Set:</strong> " + (item.StatSet || "None") + "</p>";

        if (item.ReputationValues) {
          output += "<p><strong>Reputation Values:</strong></p><ul>";
          Object.keys(item.ReputationValues).forEach(function (faction) {
            output += "<li>" + faction + ": " + item.ReputationValues[faction] + "</li>";
          });
          output += "</ul>";
        }

        Object.keys(item).forEach(function (field) {
          var value = item[field];

          if (field === "BuyPrice" || field === "SellPrice") {
            return;
          }

          if (typeof value === "boolean") {
            output += renderCheckbox(field, value);
          }
        });

        if (item.BlueprintItem) {
          output += "<p><strong>Blueprint Item:</strong> " + item.BlueprintItem + "</p>";
        }

        output += "<hr>";
        output += "</div>";
      });
    }

    $("#search-result").html(output);
  }

});