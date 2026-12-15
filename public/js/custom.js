/******************************************
    Version: 1.0
/****************************************** */

(function($) {
    "use strict";

    /* ==============================================
    Fixed menu
    =============================================== */
    
	$(window).on('scroll', function () {
		if ($(window).scrollTop() > 50) {
			//$('.top-navbar').addClass('fixed-menu');
		} else {
			//$('.top-navbar').removeClass('fixed-menu');
		}
	});

    /* ==============================================
    Back top
    =============================================== */
    jQuery(window).scroll(function() {
        if (jQuery(this).scrollTop() > 1) {
            jQuery('.dmtop').css({
                bottom: "10px"
            });
        } else {
            jQuery('.dmtop').css({
                bottom: "-100px"
            });
        }
    });

    /* ==============================================
	Loader disabled for instant page render -->
	=============================================== */
	
	/* ==============================================
		Scroll to top  
	============================================== */
		
	if ($('#scroll-to-top').length) {
		var scrollTrigger = 100, // px
			backToTop = function () {
				var scrollTop = $(window).scrollTop();
				if (scrollTop > scrollTrigger) {
					$('#scroll-to-top').addClass('show');
				} else {
					$('#scroll-to-top').removeClass('show');
				}
			};
		backToTop();
		$(window).on('scroll', function () {
			backToTop();
		});
		$('#scroll-to-top').on('click', function (e) {
			e.preventDefault();
			$('html,body').animate({
				scrollTop: 0
			}, 700);
		});
	}
	
    /* ==============================================
     Fun Facts -->
     =============================================== */

    function count($this) {
        var current = parseInt($this.html(), 10);
        current = current + 50; /* Where 50 is increment */
        $this.html(++current);
        if (current > $this.data('count')) {
            $this.html($this.data('count'));
        } else {
            setTimeout(function() {
                count($this)
            }, 30);
        }
    }
    $(".stat_count, .stat_count_download").each(function() {
        $(this).data('count', parseInt($(this).html(), 10));
        $(this).html('0');
        count($(this));
    });

	/* ==============================================
     Bootstrap Touch Slider -->
     =============================================== */
	 
	$('#carouselExampleControls').bsTouchSlider();
	
    /* ==============================================
     Tooltip -->
     =============================================== */
    $('[data-toggle="tooltip"]').tooltip()
    $('[data-toggle="popover"]').popover()

    /* ==============================================
     Contact -->
     =============================================== */
    jQuery(document).ready(function() {
        $('#contactform').submit(function() {
            var action = $(this).attr('action');
            $("#message").slideUp(750, function() {
                $('#message').hide();
                $('#submit')
                    .after('<img src="images/ajax-loader.gif" class="loader" />')
                    .attr('disabled', 'disabled');
                $.post(action, {
                        first_name: $('#first_name').val(),
                        last_name: $('#last_name').val(),
                        email: $('#email').val(),
                        phone: $('#phone').val(),
                        select_service: $('#select_service').val(),
                        select_price: $('#select_price').val(),
                        comments: $('#comments').val(),
                        verify: $('#verify').val()
                    },
                    function(data) {
                        document.getElementById('message').innerHTML = data;
                        $('#message').slideDown('slow');
                        $('#contactform img.loader').fadeOut('slow', function() {
                            $(this).remove()
                        });
                        $('#submit').removeAttr('disabled');
                        if (data.match('success') != null) $('#contactform').slideUp('slow');
                    }
                );
            });
            return false;
        });
    });

    /* ==============================================
     In-Window Google Form Popup Modal
     =============================================== */
    function initGoogleFormModal() {
        var modalEl = document.getElementById('cemc-form-modal');
        var titleEl = document.getElementById('cemc-form-modal-title');
        var iframeEl = document.getElementById('cemc-form-iframe');
        var bodyEl = modalEl ? modalEl.querySelector('.cemc-form-body') : null;
        var closeBtn = modalEl ? modalEl.querySelector('.cemc-form-close') : null;
        if (!modalEl || !titleEl || !iframeEl || !bodyEl || !closeBtn) {
            return;
        }

        var lastTrigger = null;
        var loadRequestId = 0;

        function closeFormModal() {
            if (!modalEl.classList.contains('is-open')) {
                return;
            }
            loadRequestId += 1;
            modalEl.classList.remove('is-open');
            modalEl.setAttribute('aria-hidden', 'true');
            bodyEl.classList.remove('is-loading');
            iframeEl.setAttribute('src', 'about:blank');
            document.body.style.overflow = '';
            if (lastTrigger && typeof lastTrigger.focus === 'function') {
                lastTrigger.focus();
            }
            lastTrigger = null;
        }

        function setIframeUrl(url, reqId) {
            if (reqId !== loadRequestId || !modalEl.classList.contains('is-open')) {
                return;
            }
            iframeEl.setAttribute('src', url);
        }

        function openFormModal(triggerEl) {
            var embedUrl = triggerEl.getAttribute('data-form-embed') || triggerEl.getAttribute('href') || '';
            if (!embedUrl) {
                return;
            }
            var formTitle = triggerEl.getAttribute('data-form-title') || triggerEl.textContent || 'Form';
            var $navCollapse = $('#navbars-host');
            if ($navCollapse.hasClass('show') && typeof $navCollapse.collapse === 'function') {
                $navCollapse.collapse('hide');
            }

            lastTrigger = triggerEl;
            loadRequestId += 1;
            var currentReq = loadRequestId;

            titleEl.textContent = formTitle.trim();
            bodyEl.classList.add('is-loading');
            modalEl.classList.add('is-open');
            modalEl.setAttribute('aria-hidden', 'false');
            document.body.style.overflow = 'hidden';
            closeBtn.focus();

            if (/^https:\/\/forms\.gle\//i.test(embedUrl) && typeof window.fetch === 'function') {
                window.fetch('/api/resolve-form?url=' + encodeURIComponent(embedUrl))
                    .then(function(res) {
                        return res.ok ? res.json() : null;
                    })
                    .then(function(data) {
                        setIframeUrl(data && data.embedUrl ? data.embedUrl : embedUrl, currentReq);
                    })
                    .catch(function() {
                        setIframeUrl(embedUrl, currentReq);
                    });
                return;
            }

            setIframeUrl(embedUrl, currentReq);
        }

        iframeEl.addEventListener('load', function() {
            if (iframeEl.getAttribute('src') !== 'about:blank') {
                bodyEl.classList.remove('is-loading');
            }
        });

        closeBtn.addEventListener('click', function() {
            closeFormModal();
        });

        modalEl.addEventListener('click', function(e) {
            if (e.target === modalEl) {
                closeFormModal();
            }
        });

        document.addEventListener('keydown', function(e) {
            if (e.key === 'Escape' && modalEl.classList.contains('is-open')) {
                closeFormModal();
            }
        });

        $(document).on('click', 'a[data-form-popup="true"]', function(e) {
            if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.which === 2) {
                return;
            }
            e.preventDefault();
            openFormModal(this);
        });
    }

    initGoogleFormModal();
	
})(jQuery);