<?php
class ControllerExtensionModuleCkeditor extends Controller {
	private $error = array();
	private $themes = array('light', 'dark', 'admin');

	public function index() {
		$this->load->language('extension/module/ckeditor');

		$this->document->setTitle($this->language->get('heading_title'));

		$this->load->model('setting/setting');

		if (($this->request->server['REQUEST_METHOD'] == 'POST') && $this->validate()) {
			$this->model_setting_setting->editSetting('module_ckeditor', array(
				'module_ckeditor_status' => (int)$this->request->post['module_ckeditor_status'],
				'module_ckeditor_height' => (int)$this->request->post['module_ckeditor_height'],
				'module_ckeditor_theme' => $this->request->post['module_ckeditor_theme'],
				'module_ckeditor_responsive' => (int)!empty($this->request->post['module_ckeditor_responsive'])
			));

			$this->session->data['success'] = $this->language->get('text_success');

			$this->response->redirect($this->url->link('marketplace/extension', 'user_token=' . $this->session->data['user_token'] . '&type=module', true));
		}

		if (isset($this->error['warning'])) {
			$data['error_warning'] = $this->error['warning'];
		} else {
			$data['error_warning'] = '';
		}

		if (isset($this->error['height'])) {
			$data['error_height'] = $this->error['height'];
		} else {
			$data['error_height'] = '';
		}

		$data['breadcrumbs'] = array();

		$data['breadcrumbs'][] = array(
			'text' => $this->language->get('text_home'),
			'href' => $this->url->link('common/dashboard', 'user_token=' . $this->session->data['user_token'], true)
		);

		$data['breadcrumbs'][] = array(
			'text' => $this->language->get('text_extension'),
			'href' => $this->url->link('marketplace/extension', 'user_token=' . $this->session->data['user_token'] . '&type=module', true)
		);

		$data['breadcrumbs'][] = array(
			'text' => $this->language->get('heading_title'),
			'href' => $this->url->link('extension/module/ckeditor', 'user_token=' . $this->session->data['user_token'], true)
		);

		$data['action'] = $this->url->link('extension/module/ckeditor', 'user_token=' . $this->session->data['user_token'], true);

		$data['cancel'] = $this->url->link('marketplace/extension', 'user_token=' . $this->session->data['user_token'] . '&type=module', true);

		if (isset($this->request->post['module_ckeditor_status'])) {
			$data['module_ckeditor_status'] = $this->request->post['module_ckeditor_status'];
		} else {
			$data['module_ckeditor_status'] = $this->config->get('module_ckeditor_status');
		}

		if (isset($this->request->post['module_ckeditor_height'])) {
			$data['module_ckeditor_height'] = $this->request->post['module_ckeditor_height'];
		} elseif ($this->config->get('module_ckeditor_height')) {
			$data['module_ckeditor_height'] = $this->config->get('module_ckeditor_height');
		} else {
			$data['module_ckeditor_height'] = 300;
		}

		if (isset($this->request->post['module_ckeditor_theme'])) {
			$data['module_ckeditor_theme'] = $this->request->post['module_ckeditor_theme'];
		} else {
			$data['module_ckeditor_theme'] = $this->getTheme();
		}

		if ($this->request->server['REQUEST_METHOD'] == 'POST') {
			$data['module_ckeditor_responsive'] = !empty($this->request->post['module_ckeditor_responsive']);
		} else {
			$data['module_ckeditor_responsive'] = $this->isResponsive();
		}

		$data['themes'] = array();

		foreach ($this->themes as $theme) {
			$data['themes'][] = array(
				'value' => $theme,
				'text'  => $this->language->get('text_theme_' . $theme)
			);
		}

		$data['header'] = $this->load->controller('common/header');
		$data['column_left'] = $this->load->controller('common/column_left');
		$data['footer'] = $this->load->controller('common/footer');

		$this->response->setOutput($this->load->view('extension/module/ckeditor', $data));
	}

	public function install() {
		if (!$this->user->hasPermission('modify', 'extension/extension/module')) {
			return;
		}

		$this->load->model('setting/event');

		$this->model_setting_event->deleteEventByCode('ckeditor');
		$this->model_setting_event->addEvent('ckeditor', 'admin/view/*/after', 'extension/module/ckeditor/viewAfter', 1, 0);

		$this->load->model('setting/setting');

		$this->model_setting_setting->editSetting('module_ckeditor', array(
			'module_ckeditor_status' => 1,
			'module_ckeditor_height' => 300,
			'module_ckeditor_theme' => 'light',
			'module_ckeditor_responsive' => 1
		));
	}

	public function uninstall() {
		if (!$this->user->hasPermission('modify', 'extension/extension/module')) {
			return;
		}

		$this->load->model('setting/event');

		$this->model_setting_event->deleteEventByCode('ckeditor');

		$this->load->model('setting/setting');

		$this->model_setting_setting->deleteSetting('module_ckeditor');
	}

	public function viewAfter(&$route, &$data, &$output) {
		if (!$this->config->get('module_ckeditor_status') || !is_string($output)) {
			return;
		}

		if (!preg_match('/data-toggle=(["\'])summernote\1/', $output) || strpos($output, 'ckeditor5/opencart.js') !== false) {
			return;
		}

		$body = strripos($output, '</body>');

		if ($body === false) {
			return;
		}

		$version = '49.2.1';
		$path = 'view/javascript/ckeditor5/';
		$query = '?v=' . $version;
		$shim = '<script type="text/javascript" src="' . $path . 'summernote-shim.js' . $this->getQuery($path . 'summernote-shim.js', $query) . '"></script>';

		$html = $output;

		$asset = '[^"\'<>]*\/summernote\/';

		$patterns = array(
			'~<link\b[^>]*href=(["\'])' . $asset . '[^"\'<>]*\.css[^"\'<>]*\1[^>]*>\s*~i',
			'~<script\b[^>]*src=(["\'])' . $asset . '(?:summernote-image-attributes|opencart|lang\/[^"\'<>]*)\.js[^"\'<>]*\1[^>]*>\s*</script>\s*~i'
		);

		foreach ($patterns as $pattern) {
			$stripped = preg_replace($pattern, '', $html);

			if ($stripped !== null) {
				$html = $stripped;
			}
		}

		$count = 0;

		$replaced = preg_replace('~<script\b[^>]*src=(["\'])' . $asset . 'summernote(?:\.min)?\.js[^"\'<>]*\1[^>]*>\s*</script>~i', $shim, $html, -1, $count);

		if ($replaced !== null) {
			$html = $replaced;
		}

		$body = strripos($html, '</body>');

		if ($body === false) {
			return;
		}

		$language = $this->getLanguage($path);

		$labels = $this->getLabels();

		$settings = array(
			'token' => isset($this->session->data['user_token']) ? $this->session->data['user_token'] : '',
			'language' => $language,
			'height' => max(150, min(2000, (int)$this->config->get('module_ckeditor_height') ?: 300)),
			'label' => $labels['text_image'],
			'labels' => $labels,
			'responsive' => $this->isResponsive(),
			'catalog' => $this->request->server['HTTPS'] ? HTTPS_CATALOG : HTTP_CATALOG
		);

		$tags = '<link href="' . $path . 'ckeditor5.css' . $this->getQuery($path . 'ckeditor5.css', $query) . '" rel="stylesheet" type="text/css" />' . "\n";

		$theme = $this->getTheme();

		if ($theme != 'light') {
			$tags .= '<link href="' . $path . 'theme-' . $theme . '.css' . $this->getQuery($path . 'theme-' . $theme . '.css', $query) . '" rel="stylesheet" type="text/css" />' . "\n";
		}
		$tags .= '<script type="text/javascript">window.ocCkeditor = ' . json_encode($settings, JSON_HEX_TAG | JSON_HEX_AMP | JSON_HEX_APOS | JSON_HEX_QUOT) . ';</script>' . "\n";

		if (!$count) {
			$tags .= $shim . "\n";
		}

		$tags .= '<script type="text/javascript" src="' . $path . 'ckeditor5.umd.js' . $this->getQuery($path . 'ckeditor5.umd.js', $query) . '"></script>' . "\n";

		if ($language) {
			$tags .= '<script type="text/javascript" src="' . $path . 'translations/' . $language . '.umd.js' . $this->getQuery($path . 'translations/' . $language . '.umd.js', $query) . '"></script>' . "\n";
		}

		$tags .= '<script type="text/javascript" src="' . $path . 'opencart.js' . $this->getQuery($path . 'opencart.js', $query) . '"></script>' . "\n";

		$output = substr($html, 0, $body) . $tags . substr($html, $body);
	}

	protected function getQuery($file, $query) {
		$time = is_file(DIR_APPLICATION . $file) ? (int)filemtime(DIR_APPLICATION . $file) : 0;

		return $query . '.' . $time;
	}

	protected function isResponsive() {
		return (string)$this->config->get('module_ckeditor_responsive') !== '0';
	}

	protected function getTheme() {
		$theme = (string)$this->config->get('module_ckeditor_theme');

		if (in_array($theme, $this->themes, true)) {
			return $theme;
		}

		return 'light';
	}

	protected function getLanguage($path) {
		$code = strtolower((string)$this->language->get('code'));

		$candidates = array($code);

		if (strpos($code, '-') !== false) {
			$candidates[] = substr($code, 0, strpos($code, '-'));
		}

		foreach ($candidates as $candidate) {
			if (!preg_match('/^[a-z]{2,3}(-[a-z]{2,4})?$/', $candidate)) {
				continue;
			}

			if ($candidate == 'en') {
				return '';
			}

			if (is_file(DIR_APPLICATION . $path . 'translations/' . $candidate . '.umd.js')) {
				return $candidate;
			}
		}

		return '';
	}

	protected function getLabels() {
		$language = new Language((string)$this->config->get('config_admin_language'));
		$language->load('extension/module/ckeditor');

		$keys = array(
			'text_image', 'text_link_catalog', 'text_link_product', 'text_link_category', 'text_link_manufacturer',
			'text_link_article', 'text_link_search', 'text_link_empty', 'text_link_unavailable', 'text_icon_button',
			'text_icon_search', 'text_icon_empty', 'text_icon_set_fa', 'text_icon_set_glyphicon', 'text_close', 'text_resize'
		);

		$labels = array();

		foreach ($keys as $key) {
			$labels[$key] = $language->get($key);
		}

		return $labels;
	}

	protected function validate() {
		if (!$this->user->hasPermission('modify', 'extension/module/ckeditor')) {
			$this->error['warning'] = $this->language->get('error_permission');
		}

		if (!isset($this->request->post['module_ckeditor_theme']) || !in_array($this->request->post['module_ckeditor_theme'], $this->themes, true)) {
			$this->error['warning'] = $this->language->get('error_theme');
		}

		if (!isset($this->request->post['module_ckeditor_height']) || (int)$this->request->post['module_ckeditor_height'] < 150 || (int)$this->request->post['module_ckeditor_height'] > 2000) {
			$this->error['height'] = $this->language->get('error_height');
		}

		return !$this->error;
	}
}
