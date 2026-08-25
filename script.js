document.addEventListener('DOMContentLoaded', () => {
    document.querySelectorAll('.project-card').forEach((card, i) => {
        card.setAttribute('data-aos', 'fade-up');
        card.setAttribute('data-aos-duration', '300');
        card.setAttribute('data-aos-delay', String(Math.min(i * 30, 150)));
    });

    AOS.init({
        once: true,
        offset: 20,
        duration: 300,
        easing: 'ease-out-cubic'
    });

    document.querySelectorAll('a.project-card').forEach((link) => {
        link.addEventListener('click', () => {
            link.classList.add('is-tapped');
            setTimeout(() => link.classList.remove('is-tapped'), 150);
        });
    });
});
