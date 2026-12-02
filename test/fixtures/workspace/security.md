# Security fixture

The following payloads must never execute or appear as active content in the preview.

<script>window.__xss = true;</script>

<a href="javascript:alert('xss')" onclick="alert('xss')">bad link</a>

<img src="x" onerror="alert('xss')" alt="bad image" />

Normal text continues to render.
