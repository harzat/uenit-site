(function () {
  fetch('/data/statutes/statutes.json')
    .then(function (response) {
      if (!response.ok) throw new Error('Failed to load statutes.json');
      return response.json();
    })
    .then(function (data) {
      var pdfEn = data.pdf_en;
      var pdfTr = data.pdf_tr;

      // Wire EN PDF download links
      document.querySelectorAll('[data-statutes="pdf-en-download"]').forEach(function (el) {
        el.href = pdfEn;
      });

      // Wire TR PDF download links
      document.querySelectorAll('[data-statutes="pdf-tr-download"]').forEach(function (el) {
        el.href = pdfTr;
      });

      // Wire EN PDF view links
      document.querySelectorAll('[data-statutes="pdf-en-view"]').forEach(function (el) {
        el.href = pdfEn;
      });

      // Wire TR PDF view links
      document.querySelectorAll('[data-statutes="pdf-tr-view"]').forEach(function (el) {
        el.href = pdfTr;
      });

      // Meta text (Last adopted, location, body)
      var meta = document.getElementById('statutes-meta');
      if (meta) {
        var lastAdopted = data.last_adopted || '';
        var location = data.location || '';
        var body = data.body || '';

        meta.innerHTML =
          'Last adopted: <strong>' + lastAdopted +
          '</strong> • Location: <strong>' + location +
          '</strong> • Body: <strong>' + body + '</strong>';
      }
    })
    .catch(function (error) {
      console.error('Error loading statutes settings:', error);
    });
})();
