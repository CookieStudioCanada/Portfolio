document.addEventListener('DOMContentLoaded', () => {
    const cards = document.querySelectorAll('.project-card');

    // Scroll-triggered reveal
    const observer = new IntersectionObserver(
        (entries) => {
            entries.forEach((entry) => {
                if (entry.isIntersecting) {
                    entry.target.classList.add('is-visible');
                    observer.unobserve(entry.target);
                }
            });
        },
        { threshold: 0.12, rootMargin: '0px 0px -40px 0px' }
    );

    cards.forEach((card) => observer.observe(card));

    // Tap feedback on clickable cards
    document.querySelectorAll('a.project-card').forEach((link) => {
        link.addEventListener('click', () => {
            link.classList.add('is-tapped');
            setTimeout(() => link.classList.remove('is-tapped'), 150);
        });
    });

    // Hide scroll hint once user scrolls
    const scrollHint = document.querySelector('.scroll-hint');
    let hintHidden = false;

    const hideHint = () => {
        if (hintHidden || !scrollHint) return;
        hintHidden = true;
        scrollHint.style.transition = 'opacity 0.4s ease';
        scrollHint.style.opacity = '0';
    };

    window.addEventListener('scroll', hideHint, { once: true, passive: true });
});
