(function ($) {
	var settings = window.ocCkeditor || {};
	var CK = window.CKEDITOR;

	if (!$ || !CK || !CK.ClassicEditor) {
		return;
	}

	var pluginNames = [
		'Essentials', 'Autoformat', 'Paragraph', 'Heading', 'Bold', 'Italic', 'Underline', 'Strikethrough',
		'Subscript', 'Superscript', 'Code', 'RemoveFormat', 'FontFamily', 'FontSize', 'FontColor',
		'FontBackgroundColor', 'Highlight', 'Alignment', 'Link', 'AutoLink', 'LinkImage', 'List',
		'ListProperties', 'TodoList', 'BlockQuote', 'Indent', 'IndentBlock', 'Image', 'ImageCaption',
		'ImageStyle', 'ImageToolbar', 'ImageResize', 'ImageTextAlternative', 'Table', 'TableToolbar',
		'TableProperties', 'TableCellProperties', 'TableColumnResize', 'TableCaption', 'MediaEmbed',
		'HorizontalLine', 'PageBreak', 'SpecialCharacters', 'SpecialCharactersEssentials', 'SourceEditing',
		'GeneralHtmlSupport', 'FindAndReplace', 'Fullscreen', 'PasteFromOffice', 'SelectAll', 'ShowBlocks',
		'CodeBlock', 'HtmlEmbed', 'Style', 'Bookmark'
	];

	function openFilemanager(editor) {
		$('#modal-image').remove();

		$.ajax({
			url: 'index.php?route=common/filemanager&user_token=' + encodeURIComponent(settings.token || ''),
			dataType: 'html',
			success: function (html) {
				$('body').append('<div id="modal-image" class="modal">' + html + '</div>');

				if (document.querySelector('.ck-fullscreen')) {
					$('#modal-image').css('z-index', 10050).one('shown.bs.modal', function () {
						$('.modal-backdrop').last().css('z-index', 10040);
					});
				}

				$('#modal-image').modal('show');

				$('#modal-image').delegate('a.thumbnail', 'click', function (e) {
					e.preventDefault();

					editor.execute('insertImage', {source: $(this).attr('href')});

					if (settings.responsive && editor.commands.get('imageStyle')) {
						editor.execute('imageStyle', {value: 'imgResponsive'});
					}

					$('#modal-image').modal('hide');
				});
			}
		});
	}

	var FilemanagerButton = null;

	if (CK.Plugin && CK.ButtonView) {
		FilemanagerButton = class extends CK.Plugin {
			init() {
				var editor = this.editor;

				editor.ui.componentFactory.add('ocFilemanager', function (locale) {
					var view = new CK.ButtonView(locale);

					view.set({
						label: settings.label || 'Image',
						icon: CK.IconImage,
						tooltip: true
					});

					view.on('execute', function () {
						openFilemanager(editor);
					});

					return view;
				});
			}
		};
	}

	var InlineIcon = null;

	if (CK.Plugin && CK.Widget && CK.toWidget) {
		InlineIcon = class extends CK.Plugin {
			static get requires() {
				return [CK.Widget];
			}

			init() {
				var editor = this.editor;

				editor.model.schema.register('ocInline', {
					inheritAllFrom: '$inlineObject',
					allowAttributes: ['ocName', 'ocAttrs', 'linkHref']
				});

				editor.data.upcastDispatcher.on('element', function (evt, data, conversionApi) {
					var element = data.viewItem;

					if (!element.is('element') || (element.name !== 'i' && element.name !== 'span') || element.childCount || !element.hasAttribute('class')) {
						return;
					}

					if (!conversionApi.consumable.test(element, {name: true})) {
						return;
					}

					var attrs = {};

					Array.from(element.getAttributeKeys()).forEach(function (key) {
						attrs[key] = element.getAttribute(key);
					});

					var item = conversionApi.writer.createElement('ocInline', {ocName: element.name, ocAttrs: JSON.stringify(attrs)});

					if (!conversionApi.safeInsert(item, data.modelCursor)) {
						return;
					}

					conversionApi.consumable.consume(element, {name: true});
					conversionApi.consumable.consume(element, {attributes: Array.from(element.getAttributeKeys())});
					conversionApi.consumable.consume(element, {classes: Array.from(element.getClassNames())});
					conversionApi.consumable.consume(element, {styles: Array.from(element.getStyleNames(true))});

					conversionApi.updateConversionResult(item, data);
				}, {priority: 'highest'});

				function build(modelElement, writer, empty) {
					var attrs = {};

					try {
						attrs = JSON.parse(modelElement.getAttribute('ocAttrs') || '{}');
					} catch (e) {
						attrs = {};
					}

					if (empty) {
						return writer.createEmptyElement(modelElement.getAttribute('ocName') || 'i', attrs);
					}

					return writer.createContainerElement(modelElement.getAttribute('ocName') || 'i', attrs);
				}

				editor.conversion.for('dataDowncast').elementToElement({
					model: 'ocInline',
					view: function (modelElement, conversionApi) {
						return build(modelElement, conversionApi.writer, true);
					}
				});

				editor.conversion.for('editingDowncast').elementToElement({
					model: 'ocInline',
					view: function (modelElement, conversionApi) {
						return CK.toWidget(build(modelElement, conversionApi.writer), conversionApi.writer, {label: 'icon'});
					}
				});
			}
		};
	}

	var labels = settings.labels || {};

	function text(key, fallback) {
		return labels[key] || fallback;
	}

	function escapeHtml(value) {
		return $('<div>').text(value).html();
	}

	var catalogTypes = [
		{key: 'product', route: 'catalog/product/autocomplete', id: 'product_id', title: 'text_link_product', url: 'index.php?route=product/product&product_id='},
		{key: 'category', route: 'catalog/category/autocomplete', id: 'category_id', title: 'text_link_category', url: 'index.php?route=product/category&path='},
		{key: 'manufacturer', route: 'catalog/manufacturer/autocomplete', id: 'manufacturer_id', title: 'text_link_manufacturer', url: 'index.php?route=product/manufacturer/info&manufacturer_id='},
		{key: 'article', route: 'blog/article/autocomplete', id: 'article_id', title: 'text_link_article', url: 'index.php?route=blog/article&article_id='}
	];

	function insertCatalogLink(editor, url, name) {
		var selection = editor.model.document.selection;

		if (selection.isCollapsed) {
			editor.model.change(function (writer) {
				editor.model.insertContent(writer.createText(name, {linkHref: url}));
			});
		} else {
			editor.execute('link', url);
		}

		editor.editing.view.focus();
	}

	function openCatalogLink(editor) {
		$('#oc-ckeditor-link').remove();

		var options = '';

		catalogTypes.forEach(function (type) {
			options += '<option value="' + type.key + '">' + escapeHtml(text(type.title, type.key)) + '</option>';
		});

		var $modal = $(
			'<div id="oc-ckeditor-link" class="modal fade" tabindex="-1">' +
			'<div class="modal-dialog"><div class="modal-content">' +
			'<div class="modal-header"><button type="button" class="close" data-dismiss="modal">&times;</button>' +
			'<h4 class="modal-title">' + escapeHtml(text('text_link_catalog', 'Link')) + '</h4></div>' +
			'<div class="modal-body">' +
			'<div class="form-group"><select class="form-control" id="oc-ckeditor-link-type">' + options + '</select></div>' +
			'<div class="form-group"><input type="text" class="form-control" id="oc-ckeditor-link-q" autocomplete="off" placeholder="' + escapeHtml(text('text_link_search', 'Search')) + '"></div>' +
			'<div class="list-group" id="oc-ckeditor-link-list" style="max-height:320px;overflow:auto;margin-bottom:0;"></div>' +
			'</div></div></div></div>'
		);

		$('body').append($modal);

		var $type = $modal.find('#oc-ckeditor-link-type');
		var $query = $modal.find('#oc-ckeditor-link-q');
		var $list = $modal.find('#oc-ckeditor-link-list');
		var timer = null;
		var request = null;

		function render(type, items) {
			$list.empty();

			if (!items.length) {
				$list.append($('<div class="list-group-item text-muted"></div>').text(text('text_link_empty', 'Nothing found')));
				return;
			}

			items.forEach(function (item) {
				var url = (settings.catalog || '') + type.url + encodeURIComponent(item[type.id]);
				var $row = $('<a href="#" class="list-group-item"></a>').text(item.name);

				if (item.model) {
					$row.append($('<small class="text-muted"></small>').text(' ' + item.model));
				}

				$row.on('click', function (e) {
					e.preventDefault();
					insertCatalogLink(editor, url, item.name);
					$modal.modal('hide');
				});

				$list.append($row);
			});
		}

		function search() {
			var type = catalogTypes.filter(function (candidate) {
				return candidate.key === $type.val();
			})[0];

			if (request) {
				request.abort();
			}

			request = $.ajax({
				url: 'index.php?route=' + type.route + '&user_token=' + encodeURIComponent(settings.token || '') + '&filter_name=' + encodeURIComponent($query.val()),
				dataType: 'json'
			}).done(function (items) {
				if ($.isArray(items)) {
					render(type, items);
				} else {
					$list.empty().append($('<div class="list-group-item text-muted"></div>').text(text('text_link_unavailable', 'Unavailable')));
				}
			}).fail(function (xhr, status) {
				if (status === 'abort') {
					return;
				}

				$list.empty().append($('<div class="list-group-item text-muted"></div>').text(text('text_link_unavailable', 'Unavailable')));
			});
		}

		$type.on('change', search);

		$query.on('input', function () {
			clearTimeout(timer);
			timer = setTimeout(search, 250);
		});

		$modal.on('shown.bs.modal', function () {
			$query.trigger('focus');
		}).on('hidden.bs.modal', function () {
			$modal.remove();
		});

		$modal.modal('show');
		search();
	}

	var iconSets = null;

	function collectIcons(pattern) {
		var found = {};
		var list = [];

		Array.prototype.forEach.call(document.styleSheets, function (sheet) {
			var rules;

			try {
				rules = sheet.cssRules;
			} catch (e) {
				return;
			}

			Array.prototype.forEach.call(rules || [], function (rule) {
				var selector = rule.selectorText;
				var match;
				var regex = new RegExp(pattern.source, 'g');

				if (!selector) {
					return;
				}

				while ((match = regex.exec(selector)) !== null) {
					if (!found[match[1]]) {
						found[match[1]] = true;
						list.push(match[1]);
					}
				}
			});
		});

		return list;
	}

	function getIconSets() {
		if (iconSets) {
			return iconSets;
		}

		iconSets = [
			{key: 'fa', title: 'text_icon_set_fa', base: 'fa', tag: 'i', icons: collectIcons(/\.(fa-[a-z0-9-]+)::?before/)},
			{key: 'glyphicon', title: 'text_icon_set_glyphicon', base: 'glyphicon', tag: 'span', icons: collectIcons(/\.(glyphicon-[a-z0-9-]+)::?before/)}
		].filter(function (set) {
			return set.icons.length > 0;
		});

		return iconSets;
	}

	function insertIcon(editor, set, name) {
		editor.model.change(function (writer) {
			var item = writer.createElement('ocInline', {
				ocName: set.tag,
				ocAttrs: JSON.stringify({'class': set.base + ' ' + name})
			});

			editor.model.insertContent(item);
			editor.model.insertContent(writer.createText(' '));
		});

		editor.editing.view.focus();
	}

	function openIconPicker(editor) {
		var sets = getIconSets();

		$('#oc-ckeditor-icon').remove();

		if (!sets.length) {
			return;
		}

		var options = '';

		sets.forEach(function (set) {
			options += '<option value="' + set.key + '">' + escapeHtml(text(set.title, set.key)) + '</option>';
		});

		var $modal = $(
			'<div id="oc-ckeditor-icon" class="modal fade" tabindex="-1">' +
			'<div class="modal-dialog modal-lg"><div class="modal-content">' +
			'<div class="modal-header"><button type="button" class="close" data-dismiss="modal">&times;</button>' +
			'<h4 class="modal-title">' + escapeHtml(text('text_icon_button', 'Icon')) + '</h4></div>' +
			'<div class="modal-body">' +
			'<div class="row"><div class="col-sm-4"><div class="form-group"><select class="form-control" id="oc-ckeditor-icon-set">' + options + '</select></div></div>' +
			'<div class="col-sm-8"><div class="form-group"><input type="text" class="form-control" id="oc-ckeditor-icon-q" autocomplete="off" placeholder="' + escapeHtml(text('text_icon_search', 'Search')) + '"></div></div></div>' +
			'<div id="oc-ckeditor-icon-grid" style="max-height:360px;overflow:auto;"></div>' +
			'</div></div></div></div>'
		);

		$('body').append($modal);

		var $set = $modal.find('#oc-ckeditor-icon-set');
		var $query = $modal.find('#oc-ckeditor-icon-q');
		var $grid = $modal.find('#oc-ckeditor-icon-grid');

		function render() {
			var set = sets.filter(function (candidate) {
				return candidate.key === $set.val();
			})[0];
			var needle = $.trim($query.val()).toLowerCase();
			var shown = 0;

			$grid.empty();

			set.icons.forEach(function (name) {
				if (needle && name.toLowerCase().indexOf(needle) === -1) {
					return;
				}

				shown++;

				var $button = $('<button type="button" class="btn btn-default"></button>')
					.css({width: '46px', height: '42px', margin: '0 4px 4px 0', fontSize: '18px', padding: '0'})
					.attr('title', name)
					.append($('<' + set.tag + '></' + set.tag + '>').addClass(set.base + ' ' + name));

				$button.on('click', function () {
					insertIcon(editor, set, name);
					$modal.modal('hide');
				});

				$grid.append($button);
			});

			if (!shown) {
				$grid.append($('<p class="text-muted"></p>').text(text('text_icon_empty', 'No icons found')));
			}
		}

		$set.on('change', render);
		$query.on('input', render);

		$modal.on('shown.bs.modal', function () {
			$query.trigger('focus');
		}).on('hidden.bs.modal', function () {
			$modal.remove();
		});

		render();
		$modal.modal('show');
	}

	var CatalogTools = null;

	if (CK.Plugin && CK.ButtonView) {
		CatalogTools = class extends CK.Plugin {
			init() {
				var editor = this.editor;

				editor.ui.componentFactory.add('ocCatalogLink', function (locale) {
					var view = new CK.ButtonView(locale);

					view.set({
						label: text('text_link_catalog', 'Link'),
						icon: CK.IconBrowseFiles,
						tooltip: true,
						withText: !CK.IconBrowseFiles
					});

					view.on('execute', function () {
						openCatalogLink(editor);
					});

					return view;
				});

				editor.ui.componentFactory.add('ocIcon', function (locale) {
					var view = new CK.ButtonView(locale);

					view.set({
						label: text('text_icon_button', 'Icon'),
						icon: CK.IconEmoji,
						tooltip: true,
						withText: !CK.IconEmoji
					});

					view.on('execute', function () {
						openIconPicker(editor);
					});

					return view;
				});
			}
		};
	}

	var TableClass = null;

	if (CK.Plugin) {
		TableClass = class extends CK.Plugin {
			init() {
				var editor = this.editor;

				if (!editor.model.schema.isRegistered('table')) {
					return;
				}

				editor.model.schema.extend('table', {allowAttributes: ['ocTableClass']});

				editor.data.upcastDispatcher.on('element:table', function (evt, data, conversionApi) {
					if (!data.viewItem.hasClass('table') || !data.modelRange) {
						return;
					}

					var item = data.modelRange.getItems().next().value;

					if (item && item.is('element', 'table')) {
						conversionApi.writer.setAttribute('ocTableClass', true, item);
					}
				}, {priority: 'low'});

				editor.data.downcastDispatcher.on('insert:table', function (evt, data, conversionApi) {
					if (!data.item.getAttribute('ocTableClass')) {
						return;
					}

					var figure = conversionApi.mapper.toViewElement(data.item);

					if (!figure) {
						return;
					}

					Array.from(figure.getChildren()).forEach(function (child) {
						if (child.is('element', 'table')) {
							conversionApi.writer.addClass('table', child);
						}
					});
				}, {priority: 'low'});
			}
		};
	}

	var plugins = pluginNames.map(function (name) {
		return CK[name];
	}).filter(Boolean);

	[FilemanagerButton, InlineIcon, TableClass, CatalogTools].forEach(function (custom) {
		if (custom) {
			plugins.push(custom);
		}
	});

	var toolbar = [
		'undo', 'redo', '|', 'sourceEditing', '|', 'heading', '|', 'fontFamily', 'fontSize', 'fontColor',
		'fontBackgroundColor', '|', 'bold', 'italic', 'underline', 'strikethrough', 'subscript',
		'superscript', 'code', 'removeFormat', '|', 'alignment', '|', 'bulletedList', 'numberedList',
		'todoList', 'outdent', 'indent', '|', 'link', 'ocCatalogLink', 'ocFilemanager', 'insertTable', 'mediaEmbed',
		'blockQuote', 'codeBlock', 'horizontalLine', 'specialCharacters', 'ocIcon', 'pageBreak', 'htmlEmbed', 'bookmark', '|',
		'style', 'findAndReplace', 'showBlocks', 'fullscreen'
	];

	function addResizer(editor) {
		var root = editor.ui.element;
		var editable = editor.ui.getEditableElement();

		if (!root || !editable) {
			return;
		}

		if (!document.getElementById('oc-ckeditor-resizer-style')) {
			var style = document.createElement('style');

			style.id = 'oc-ckeditor-resizer-style';
			style.textContent =
				'.ck-editor__main > .ck-editor__editable{border-bottom-left-radius:0!important;border-bottom-right-radius:0!important}' +
				'.ck-editor .ck-source-editing-area{min-height:var(--oc-ckeditor-height,300px)}' +
				'.ck-editor .ck-source-editing-area textarea{border-bottom-left-radius:0;border-bottom-right-radius:0}' +
				'.oc-ckeditor-resizer{display:flex;align-items:center;justify-content:center;height:18px;cursor:ns-resize;touch-action:none;user-select:none;' +
				'background:var(--ck-color-base-foreground,#f6f6f6);border:1px solid var(--ck-color-base-border,#ccc);border-top:0;' +
				'border-radius:0 0 var(--ck-border-radius,4px) var(--ck-border-radius,4px);color:var(--ck-color-base-text,#555)}' +
			'.oc-ckeditor-resizer:before{content:"";width:44px;height:6px;border-top:2px solid currentColor;border-bottom:2px solid currentColor;opacity:.5;transition:opacity .15s}' +
			'.oc-ckeditor-resizer:hover,.oc-ckeditor-resizer.oc-active{background:var(--ck-color-base-hover-strong,#e4e8ec)}' +
			'.oc-ckeditor-resizer:hover:before,.oc-ckeditor-resizer.oc-active:before{opacity:1}';
			document.head.appendChild(style);
		}

		var grip = document.createElement('div');

		grip.className = 'oc-ckeditor-resizer';
		grip.title = text('text_resize', 'Drag to change the height');
		root.appendChild(grip);

		root.style.setProperty('--oc-ckeditor-height', (settings.height || 300) + 'px');

		var startY = 0;
		var startHeight = 0;

		function setHeight(value) {
			var height = Math.max(120, Math.round(value));

			root.style.setProperty('--oc-ckeditor-height', height + 'px');

			editor.editing.view.change(function (writer) {
				writer.setStyle('min-height', height + 'px', editor.editing.view.document.getRoot());
			});
		}

		var dragging = false;

		grip.addEventListener('pointerdown', function (event) {
			startY = event.clientY;
			var source = root.querySelector('.ck-source-editing-area');

			startHeight = (source && source.offsetParent ? source : editable).getBoundingClientRect().height;
			dragging = true;
			grip.classList.add('oc-active');

			try {
				grip.setPointerCapture(event.pointerId);
			} catch (e) {
				dragging = true;
			}

			event.preventDefault();
		});

		grip.addEventListener('pointermove', function (event) {
			if (dragging) {
				setHeight(startHeight + event.clientY - startY);
			}
		});

		function stop(event) {
			dragging = false;
			grip.classList.remove('oc-active');

			try {
				grip.releasePointerCapture(event.pointerId);
			} catch (e) {
				dragging = false;
			}
		}

		grip.addEventListener('pointerup', stop);
		grip.addEventListener('pointercancel', stop);
	}

	function createEditor(element) {
		var config = {
			licenseKey: 'GPL',
			plugins: plugins,
			toolbar: {items: toolbar, shouldNotGroupWhenFull: true},
			htmlSupport: {
				allow: [{name: /^.*$/, attributes: true, classes: true, styles: true}]
			},
			image: {
				insert: {type: 'inline'},
				resizeUnit: '%',
				resizeOptions: [
					{name: 'resizeImage:original', value: null, label: 'Original'},
					{name: 'resizeImage:25', value: '25', label: '25%'},
					{name: 'resizeImage:50', value: '50', label: '50%'},
					{name: 'resizeImage:75', value: '75', label: '75%'}
				],
				styles: {
					options: [
						'inline', 'block', 'side',
						{name: 'imgResponsive', title: 'Responsive (img-responsive)', icon: 'full', modelElements: ['imageInline', 'imageBlock'], className: 'img-responsive'}
					]
				},
				toolbar: ['imageTextAlternative', 'toggleImageCaption', '|', 'imageStyle:inline', 'imageStyle:block', 'imageStyle:side', 'imageStyle:imgResponsive', '|', 'resizeImage', '|', 'linkImage']
			},
			list: {
				properties: {styles: true, startIndex: true, reversed: true}
			},
			style: {
				definitions: [
					{name: 'Lead', element: 'p', classes: ['lead']},
					{name: 'Muted', element: 'p', classes: ['text-muted']},
					{name: 'Info', element: 'p', classes: ['text-info']},
					{name: 'Alert info', element: 'div', classes: ['alert', 'alert-info']},
					{name: 'Alert warning', element: 'div', classes: ['alert', 'alert-warning']},
					{name: 'Alert danger', element: 'div', classes: ['alert', 'alert-danger']},
					{name: 'Alert success', element: 'div', classes: ['alert', 'alert-success']},
					{name: 'Button', element: 'a', classes: ['btn', 'btn-primary']},
					{name: 'Button default', element: 'a', classes: ['btn', 'btn-default']},
					{name: 'Table', element: 'table', classes: ['table']},
					{name: 'Table striped', element: 'table', classes: ['table', 'table-striped']},
					{name: 'Table bordered', element: 'table', classes: ['table', 'table-bordered']},
					{name: 'Table hover', element: 'table', classes: ['table', 'table-hover']}
				]
			},
			heading: {
				options: [
					{model: 'paragraph', title: 'Paragraph', class: 'ck-heading_paragraph'},
					{model: 'heading1', view: 'h1', title: 'Heading 1', class: 'ck-heading_heading1'},
					{model: 'heading2', view: 'h2', title: 'Heading 2', class: 'ck-heading_heading2'},
					{model: 'heading3', view: 'h3', title: 'Heading 3', class: 'ck-heading_heading3'},
					{model: 'heading4', view: 'h4', title: 'Heading 4', class: 'ck-heading_heading4'},
					{model: 'heading5', view: 'h5', title: 'Heading 5', class: 'ck-heading_heading5'},
					{model: 'heading6', view: 'h6', title: 'Heading 6', class: 'ck-heading_heading6'}
				]
			}
		};

		if (settings.language) {
			config.language = settings.language;
		}

		config.initialData = element.value.replace(/(<(i|span)\b[^>]*\bclass="[^"]*"[^>]*><\/\2>)\s+/gi, '$1&nbsp;');

		return CK.ClassicEditor.create(element, config).then(function (editor) {
			element.ocCkeditor = editor;

			editor.editing.view.change(function (writer) {
				writer.setStyle('min-height', (settings.height || 300) + 'px', editor.editing.view.document.getRoot());
			});

			addResizer(editor);

			editor.model.document.on('change:data', function () {
				editor.updateSourceElement();
			});

			$(element.form).on('submit', function () {
				editor.updateSourceElement();
			});

			return editor;
		});
	}

	$(function () {
		$('[data-toggle="summernote"]').each(function () {
			var element = this;

			createEditor(element).catch(function (error) {
				if (window.console) {
					window.console.error(error);
				}
			});
		});
	});
}(window.jQuery));
