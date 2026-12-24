package io.github.nikolavetnic.saksgang.caseapi.web;

import org.springframework.context.annotation.Configuration;
import org.springframework.http.CacheControl;
import org.springframework.web.servlet.config.annotation.InterceptorRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;
import org.springframework.web.servlet.mvc.WebContentInterceptor;

@Configuration(proxyBeanMethods = false)
class WebConfiguration implements WebMvcConfigurer {

	/**
	 * Keeps API responses out of HTTP caches. They contain personal data, and the ETag of a grant
	 * application does not change with its notes, so a cache that revalidates with it would miss new notes.
	 */
	@Override
	public void addInterceptors(InterceptorRegistry registry) {
		var noStore = new WebContentInterceptor();
		noStore.setCacheControl(CacheControl.noStore());
		registry.addInterceptor(noStore).addPathPatterns("/api/**");
	}

}
