// JSONP transport for NOAA ERDDAP servers, which support &.jsonp=callback
// on .json responses but send no CORS headers, so plain fetch() is blocked
// in browsers.

let counter = 0;

export function fetchJSONP(url, timeout = 12000) {
  return new Promise((resolve, reject) => {
    const cbName = `__erddap_cb_${Date.now()}_${counter++}`;
    const script = document.createElement('script');
    const sep = url.includes('?') ? '&' : '?';

    const timer = setTimeout(() => {
      cleanup();
      reject(new Error('JSONP timeout'));
    }, timeout);

    function cleanup() {
      clearTimeout(timer);
      delete window[cbName];
      script.remove();
    }

    window[cbName] = (data) => {
      cleanup();
      resolve(data);
    };

    script.onerror = () => {
      cleanup();
      reject(new Error('JSONP load failed'));
    };

    script.src = `${url}${sep}.jsonp=${cbName}`;
    document.head.appendChild(script);
  });
}
