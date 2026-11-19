/******************************************
    Version: 1.0
/****************************************** */

(function($) {
    "use strict";

	
	// Smooth scrolling using jQuery easing
	  $('a.js-scroll-trigger[href*="#"]:not([href="#"])').click(function() {
		if (location.pathname.replace(/^\//, '') == this.pathname.replace(/^\//, '') && location.hostname == this.hostname) {
		  var target = $(this.hash);
		  target = target.length ? target : $('[name=' + this.hash.slice(1) + ']');
		  var topOffset = this.hash === '#portfolio' ? 90 : 54;
		  if (target.length) {
			var projectFilter = this.getAttribute('data-project-filter');
			if (projectFilter) {
			  var projectButton = target[0].querySelector('.filter-button-group button[data-filter="' + projectFilter + '"]');
			  if (projectButton) {
				projectButton.click();
				projectButton.focus({ preventScroll: true });
			  }
			}
			$('html, body').animate({
			  scrollTop: (target.offset().top - topOffset)
			}, 1000, "easeInOutExpo");
			return false;
		  }
		}
	  });
	
    // Closes responsive menu when a scroll trigger link is clicked
	  $('.js-scroll-trigger').click(function() {
		$('.navbar-collapse').collapse('hide');
	  });

	// Activate scrollspy to add active class to navbar items on scroll
	  $('body').scrollspy({
		target: '#mainNav',
		offset: 56
	  });

	// Collapse Navbar
	  var navbarCollapse = function() {
		if ($("#mainNav").offset().top > 100) {
		  $("#mainNav").addClass("navbar-shrink");
		} else {
		  $("#mainNav").removeClass("navbar-shrink");
		}
	  };
	// Collapse now if page is not at top
	  navbarCollapse();
	  // Collapse the navbar when page is scrolled
	  $(window).scroll(navbarCollapse);

	// Hide navbar when modals trigger
	  $('.portfolio-modal').on('show.bs.modal', function(e) {
		$(".navbar").addClass("d-none");
	  })
	  $('.portfolio-modal').on('hidden.bs.modal', function(e) {
		$(".navbar").removeClass("d-none");
	  })

    // Scroll to top  		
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
	
	// Banner 
	
  
	$(document).ready(function(){			
		$('.ct-slick-homepage').on('init', function(event, slick){
			$('.animated').addClass('activate fadeIn');
		});		

		// kropki w każdym panelu: 4 strony, aktywna podświetlona
		(function () {
			var $home = $('.ct-slick-homepage');
			var $items = $home.find('.item');
			$items.each(function () {
				var $dots = $('<div class="hero-dots" role="tablist"></div>');
				$items.each(function (i) {
					$dots.append($('<button type="button" role="tab" data-hero-dot="' + i + '" aria-label="' + (i + 1) + '/' + $items.length + '"></button>'));
				});
				$(this).find('.slider-inner').append($dots);
			});
			$home.on('click', '[data-hero-dot]', function () {
				$home.slick('slickGoTo', parseInt($(this).attr('data-hero-dot'), 10));
			});
			function mark(i) {
				$home.find('[data-hero-dot]').removeClass('is-active').attr('aria-selected', 'false')
					.filter('[data-hero-dot="' + i + '"]').addClass('is-active').attr('aria-selected', 'true');
			}
			$home.on('init', function () { mark(0); });
			$home.on('beforeChange', function (e, slick, cur, next) { mark(next); });
		})();

		$('.ct-slick-homepage').slick({
			autoplay: false,
			autoplaySpeed: 3000,
			fade: true,
			cssEase: 'ease',
			speed: 0,
			pauseOnHover: false
		});			
		
		$('.ct-slick-homepage').on('afterChange', function(event, slick, currentSlide) {
		  $('.animated').removeClass('off');
		  $('.animated').addClass('activate fadeIn');
		});		

		$('.ct-slick-homepage').on('beforeChange', function(event, slick, currentSlide) {
		  $('.animated').removeClass('activate fadeIn');
		  $('.animated').addClass('off');
		});
	});
  
    // Hover
	$(".hover").mouseleave(
	  function() {
		$(this).removeClass("hover");
	  }
	);
  
    // LOADER
    $(window).load(function() {
        $("#preloader").on(500).fadeOut();
        $(".preloader").on(600).fadeOut("slow");
    });

	// Gallery Filter
        var Container = $('.container');
        Container.imagesLoaded(function () {
            var $grid = $('.gallery-list').isotope({
                itemSelector: '.gallery-grid'
            });
            var $filters = $('.gallery-menu');
            var $allItems = $grid.find('.gallery-grid');
            var $prev = $('#portfolio-prev');
            var $next = $('#portfolio-next');
            var $status = $('#portfolio-page-status');
            var $pager = $('#portfolio-pager');
            var $realestateTab = $('#realestate-tab');
            var $researchTab = $('#research-tab');
            var $knowledgeTab = $('#knowledge-tab');
            var $astroTab = $('#astro-tab');
            var $galleryList = $('.gallery-list');
            var itemsPerPage = 9;
            var currentPage = 1;
            var currentFilter = '.gal_realestate';
            var totalPages = 1;

            function getFilteredItems() {
                if (currentFilter === '*') {
                    return $allItems;
                }
                return $allItems.filter(currentFilter);
            }

            function applyPage() {
                if (currentFilter === '.gal_realestate') {
                    $realestateTab.css('display', 'grid');
                    $researchTab.hide();
                    $knowledgeTab.hide();
                    $astroTab.hide();
                    $galleryList.hide();
                    $pager.hide();
                    return;
                }

                if (currentFilter === '.gal_research') {
                    $realestateTab.hide();
                    $researchTab.css('display', 'grid');
                    $knowledgeTab.hide();
                    $astroTab.hide();
                    $galleryList.hide();
                    $pager.hide();
                    return;
                }

                if (currentFilter === '.gal_knowledge') {
                    $realestateTab.hide();
                    $researchTab.hide();
                    $astroTab.hide();
                    $knowledgeTab.css('display', 'block');
                    $galleryList.hide();
                    $pager.hide();
                    return;
                }

                if (currentFilter === '.gal_astro') {
                    $realestateTab.hide();
                    $researchTab.hide();
                    $knowledgeTab.hide();
                    $astroTab.css('display', 'block');
                    $galleryList.hide();
                    $pager.hide();
                    return;
                }

                $realestateTab.hide();
                $researchTab.hide();
                $knowledgeTab.hide();
                $astroTab.hide();
                $galleryList.show();

                var $filtered = getFilteredItems();
                var totalItems = $filtered.length;
                totalPages = Math.max(1, Math.ceil(totalItems / itemsPerPage));
                currentPage = Math.min(currentPage, totalPages);

                var start = (currentPage - 1) * itemsPerPage;
                var end = start + itemsPerPage;

                $allItems.removeClass('page-visible');
                $filtered.slice(start, end).addClass('page-visible');

                $grid.isotope({ filter: '.page-visible' });

                $status.text(currentPage + ' / ' + totalPages);
                $prev.prop('disabled', currentPage === 1);
                $next.prop('disabled', currentPage === totalPages);
                $pager.toggle(totalItems > itemsPerPage);
            }

            $filters.on('click', 'button', function () {
                $(this).addClass('active').siblings().removeClass('active');
                currentFilter = $(this).attr('data-filter') || '*';
                currentPage = 1;
                applyPage();
            });

            $prev.on('click', function () {
                if (currentPage > 1) {
                    currentPage -= 1;
                    applyPage();
                }
            });

            $next.on('click', function () {
                if (currentPage < totalPages) {
                    currentPage += 1;
                    applyPage();
                }
            });

            applyPage();

        });

    // Portfolio contact copy email
    $(document).on('click', '.contact-tab-copy-btn', function () {
        var $btn = $(this);
        var email = $btn.attr('data-copy-email') || '';
        if (!email) return;

        function onSuccess() {
            var original = $btn.html();
            $btn.html('<i class="fa fa-check" aria-hidden="true"></i>');
            setTimeout(function () {
                $btn.html(original);
            }, 1200);
        }

        if (navigator.clipboard && navigator.clipboard.writeText) {
            navigator.clipboard.writeText(email).then(onSuccess).catch(function () {});
            return;
        }

        var tmp = $('<input type="text" />');
        $('body').append(tmp);
        tmp.val(email).select();
        document.execCommand('copy');
        tmp.remove();
        onSuccess();
    });
	
    // FUN FACTS   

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

    // CONTACT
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

})(jQuery);
