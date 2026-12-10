(function ($) {
	if (!$ || ($.fn.summernote && $.fn.summernote.ocShim)) {
		return;
	}

	$.fn.summernote = function (command, value) {
		var element = this.get(0);

		if (command === 'code') {
			var editor = element ? element.ocCkeditor : null;

			if (typeof value === 'undefined') {
				if (editor) {
					return editor.getData();
				}

				return element ? element.value : '';
			}

			if (editor) {
				editor.setData(value);
			} else if (element) {
				element.value = value;
			}
		}

		return this;
	};

	$.fn.summernote.ocShim = true;
}(window.jQuery));
