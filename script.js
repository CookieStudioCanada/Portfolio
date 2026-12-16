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

    const soonModal = document.getElementById('soon-modal');
    const soonProject = document.getElementById('soon-modal-project');
    let soonTrigger = null;

    const closeSoon = () => {
        if (soonModal.hidden) return;
        soonModal.hidden = true;
        document.body.classList.remove('modal-open');
        if (soonTrigger) soonTrigger.focus();
    };

    document.querySelectorAll('.project-soon').forEach((button) => {
        button.addEventListener('click', () => {
            const title = button.closest('.project-card')?.querySelector('.project-title');
            soonTrigger = button;
            soonProject.textContent = title ? title.textContent : '';
            soonModal.hidden = false;
            document.body.classList.add('modal-open');
            soonModal.querySelector('.soon-modal-ok').focus();
        });
    });

    soonModal.addEventListener('click', (event) => {
        if (event.target.closest('[data-close]')) closeSoon();
    });

    document.addEventListener('keydown', (event) => {
        if (event.key === 'Escape') closeSoon();
    });
});
